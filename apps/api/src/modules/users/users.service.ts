import { HttpStatus, Injectable } from '@nestjs/common';
import { DomainException } from '../../common/filters/domain-exception';
import { normalizePhoneNumber } from '../../domain/auth/credential-policy';
import {
  checkDelete,
  idsToDemote,
  shouldForcePrimary,
  successorAfterDelete,
} from '../../domain/account/primary-record-policy';
import { PrismaService } from '../../infra/prisma/prisma.service';
import type {
  CreateAddressDto,
  CreateBankInfoDto,
  UpdateAddressDto,
  UpdateProfileDto,
} from './dto/account.dto';

/**
 * Every row this service touches is scoped by `userId` **in the where clause**,
 * not filtered after loading and not inferred from the fact that a guard ran.
 *
 * A record belonging to someone else and a record that does not exist return
 * the identical 403 `NO_DATA_FOUND` (TC-AUT-08): telling the two apart would
 * let a caller enumerate which ids exist by reading the status code.
 */
function noDataFound(): DomainException {
  return new DomainException(
    'NO_DATA_FOUND',
    'Data tidak ditemukan.',
    HttpStatus.FORBIDDEN,
  );
}

export interface ProfileView {
  id: string;
  email: string;
  full_name: string;
  phone_number: string | null;
  email_verified: boolean;
  phone_verified: boolean;
  identity_status: string;
  balance_cents: string;
  created_at: string;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  // --- Profile -------------------------------------------------------------

  /** `GET /me` — one query, no per-field lookups (the N+1 gate in §9.5 S1). */
  async getProfile(userId: bigint): Promise<ProfileView> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        phoneNumber: true,
        emailVerifiedAt: true,
        phoneVerifiedAt: true,
        identityStatus: true,
        balanceCents: true,
        createdAt: true,
      },
    });
    if (!user) throw noDataFound();

    return {
      id: String(user.id),
      email: user.email,
      full_name: user.fullName,
      phone_number: user.phoneNumber,
      email_verified: user.emailVerifiedAt !== null,
      phone_verified: user.phoneVerifiedAt !== null,
      identity_status: user.identityStatus,
      // BIGINT as a string: money never round-trips through a JS number (§2.2).
      balance_cents: String(user.balanceCents),
      created_at: user.createdAt.toISOString(),
    };
  }

  async updateProfile(userId: bigint, dto: UpdateProfileDto): Promise<ProfileView> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { fullName: dto.full_name },
    });
    return this.getProfile(userId);
  }

  // --- Addresses -----------------------------------------------------------

  async listAddresses(userId: bigint) {
    const rows = await this.prisma.userAddress.findMany({
      where: { userId },
      // The district/city names are joined in the same query rather than
      // fetched per row — this is what keeps the list at a constant query
      // count instead of 1+N (measured via x-query-count).
      include: { district: { include: { city: true } } },
      orderBy: [{ isPrimary: 'desc' }, { id: 'asc' }],
    });
    return rows.map((row) => this.toAddressView(row));
  }

  async createAddress(userId: bigint, dto: CreateAddressDto) {
    const district = await this.prisma.district.findUnique({
      where: { id: BigInt(dto.district_id) },
      select: { id: true, latitude: true, longitude: true },
    });
    if (!district) {
      throw new DomainException(
        'DISTRICT_NOT_FOUND',
        'Kecamatan tidak ditemukan.',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    const existing = await this.prisma.userAddress.findMany({
      where: { userId },
      select: { id: true, isPrimary: true },
    });
    const makePrimary = shouldForcePrimary(existing, dto.is_primary ?? false);

    const created = await this.prisma.$transaction(async (tx) => {
      if (makePrimary) {
        // Demote inside the same transaction as the promotion, so the partial
        // unique index never sees two primaries and the user never sees zero.
        await tx.userAddress.updateMany({
          where: { id: { in: idsToDemote(existing, null) } },
          data: { isPrimary: false },
        });
      }
      return tx.userAddress.create({
        data: {
          userId,
          label: dto.label ?? null,
          recipientName: dto.recipient_name,
          recipientPhone: normalizePhoneNumber(dto.recipient_phone),
          addressLine: dto.address_line,
          districtId: district.id,
          postalCode: dto.postal_code ?? null,
          // GAP-05: no map picker exists, so the district centroid supplies a
          // real (coarse) coordinate instead of a fabricated one.
          latitude: district.latitude,
          longitude: district.longitude,
          isPrimary: makePrimary,
        },
        include: { district: { include: { city: true } } },
      });
    });

    return this.toAddressView(created);
  }

  async updateAddress(userId: bigint, addressId: bigint, dto: UpdateAddressDto) {
    // Scoped by userId: another user's id simply does not match, so it is
    // indistinguishable from a nonexistent one.
    const existing = await this.prisma.userAddress.findFirst({
      where: { id: addressId, userId },
      select: { id: true },
    });
    if (!existing) throw noDataFound();

    let coordinates: { latitude: unknown; longitude: unknown } | null = null;
    if (dto.district_id !== undefined) {
      const district = await this.prisma.district.findUnique({
        where: { id: BigInt(dto.district_id) },
        select: { latitude: true, longitude: true },
      });
      if (!district) {
        throw new DomainException(
          'DISTRICT_NOT_FOUND',
          'Kecamatan tidak ditemukan.',
          HttpStatus.UNPROCESSABLE_ENTITY,
        );
      }
      coordinates = district;
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.is_primary === true) {
        const siblings = await tx.userAddress.findMany({
          where: { userId },
          select: { id: true, isPrimary: true },
        });
        await tx.userAddress.updateMany({
          where: { id: { in: idsToDemote(siblings, addressId) } },
          data: { isPrimary: false },
        });
      }
      return tx.userAddress.update({
        where: { id: addressId },
        data: {
          ...(dto.label !== undefined ? { label: dto.label } : {}),
          ...(dto.recipient_name !== undefined ? { recipientName: dto.recipient_name } : {}),
          ...(dto.recipient_phone !== undefined
            ? { recipientPhone: normalizePhoneNumber(dto.recipient_phone) }
            : {}),
          ...(dto.address_line !== undefined ? { addressLine: dto.address_line } : {}),
          ...(dto.district_id !== undefined ? { districtId: BigInt(dto.district_id) } : {}),
          ...(dto.postal_code !== undefined ? { postalCode: dto.postal_code } : {}),
          ...(coordinates
            ? {
                latitude: coordinates.latitude as never,
                longitude: coordinates.longitude as never,
              }
            : {}),
          ...(dto.is_primary === true ? { isPrimary: true } : {}),
        },
        include: { district: { include: { city: true } } },
      });
    });

    return this.toAddressView(updated);
  }

  /**
   * Deleted without confirmation, matching addresses.html — the toast promises
   * it simply happens. What must not happen is being left with addresses but no
   * primary among them, so the successor is promoted in the same transaction.
   */
  async deleteAddress(userId: bigint, addressId: bigint): Promise<void> {
    const existing = await this.prisma.userAddress.findMany({
      where: { userId },
      select: { id: true, isPrimary: true },
    });

    const verdict = checkDelete(existing, addressId);
    if (verdict === 'notFound') throw noDataFound();

    await this.prisma.$transaction(async (tx) => {
      await tx.userAddress.delete({ where: { id: addressId } });
      if (verdict === 'okPromoteNext') {
        const successor = successorAfterDelete(existing, addressId);
        if (successor !== null) {
          await tx.userAddress.update({
            where: { id: successor },
            data: { isPrimary: true },
          });
        }
      }
    });
  }

  private toAddressView(row: {
    id: bigint;
    label: string | null;
    recipientName: string;
    recipientPhone: string;
    addressLine: string;
    postalCode: string | null;
    latitude: unknown;
    longitude: unknown;
    isPrimary: boolean;
    district: { id: bigint; name: string; city: { id: bigint; name: string; provinceName: string } };
  }) {
    return {
      id: String(row.id),
      label: row.label,
      recipient_name: row.recipientName,
      recipient_phone: row.recipientPhone,
      address_line: row.addressLine,
      postal_code: row.postalCode,
      district_id: String(row.district.id),
      district_name: row.district.name,
      city_id: String(row.district.city.id),
      city_name: row.district.city.name,
      province_name: row.district.city.provinceName,
      latitude: String(row.latitude),
      longitude: String(row.longitude),
      is_primary: row.isPrimary,
    };
  }

  // --- Bank infos ----------------------------------------------------------

  async listBankInfos(userId: bigint) {
    const rows = await this.prisma.userBankInfo.findMany({
      where: { userId },
      orderBy: [{ isPrimary: 'desc' }, { id: 'asc' }],
    });
    return rows.map((row) => ({
      id: String(row.id),
      bank_name: row.bankName,
      account_number: row.accountNumber,
      account_holder_name: row.accountHolderName,
      is_primary: row.isPrimary,
    }));
  }

  async createBankInfo(userId: bigint, dto: CreateBankInfoDto) {
    const existing = await this.prisma.userBankInfo.findMany({
      where: { userId },
      select: { id: true, isPrimary: true },
    });
    const makePrimary = shouldForcePrimary(existing, dto.is_primary ?? false);

    const created = await this.prisma.$transaction(async (tx) => {
      if (makePrimary) {
        await tx.userBankInfo.updateMany({
          where: { id: { in: idsToDemote(existing, null) } },
          data: { isPrimary: false },
        });
      }
      return tx.userBankInfo.create({
        data: {
          userId,
          bankName: dto.bank_name,
          accountNumber: dto.account_number,
          accountHolderName: dto.account_holder_name,
          isPrimary: makePrimary,
        },
      });
    });

    return {
      id: String(created.id),
      bank_name: created.bankName,
      account_number: created.accountNumber,
      account_holder_name: created.accountHolderName,
      is_primary: created.isPrimary,
    };
  }
}
