import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { AuthenticatedPrincipal } from '../../common/auth/jwt-auth.guard';
import { ParseBigIntPipe } from '../../common/pipes/parse-bigint.pipe';
import {
  CreateAddressDto,
  CreateBankInfoDto,
  UpdateAddressDto,
  UpdateProfileDto,
} from './dto/account.dto';
import { UsersService } from './users.service';

/**
 * §2.4.1 / §2.4.2. No route here is `@Public()`, so the globally bound
 * JwtAuthGuard applies. Note that the guard establishes *identity* only: the
 * caller's own id is taken from the verified token and passed down, and the id
 * in the URL is never trusted as a statement of ownership — the service scopes
 * every query by the principal (§9.1, TC-AUT-08).
 */
@ApiTags('account')
@ApiBearerAuth()
@Controller()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Profil + identity_status + balance_cents (§2.4.1)' })
  async getMe(@CurrentUser() principal: AuthenticatedPrincipal) {
    return this.usersService.getProfile(principal.userId);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Ubah nama lengkap saja (§2.4.1)' })
  async updateMe(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.usersService.updateProfile(principal.userId, dto);
  }

  @Get('me/addresses')
  @ApiOperation({ summary: 'Daftar alamat milik sendiri (REQ-ADDR-02)' })
  async listAddresses(@CurrentUser() principal: AuthenticatedPrincipal) {
    return this.usersService.listAddresses(principal.userId);
  }

  @Post('me/addresses')
  @ApiOperation({ summary: 'Tambah alamat (REQ-ADDR-01, 02)' })
  async createAddress(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() dto: CreateAddressDto,
  ) {
    return this.usersService.createAddress(principal.userId, dto);
  }

  @Patch('me/addresses/:id')
  @ApiOperation({ summary: 'Ubah alamat milik sendiri (REQ-ADDR-02)' })
  async updateAddress(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id', ParseBigIntPipe) id: bigint,
    @Body() dto: UpdateAddressDto,
  ) {
    return this.usersService.updateAddress(principal.userId, id, dto);
  }

  @Delete('me/addresses/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Hapus alamat milik sendiri (REQ-ADDR-02)' })
  async deleteAddress(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id', ParseBigIntPipe) id: bigint,
  ): Promise<void> {
    await this.usersService.deleteAddress(principal.userId, id);
  }

  @Get('me/bank-infos')
  @ApiOperation({ summary: 'Daftar rekening tujuan pencairan (REQ-FIN-03)' })
  async listBankInfos(@CurrentUser() principal: AuthenticatedPrincipal) {
    return this.usersService.listBankInfos(principal.userId);
  }

  @Post('me/bank-infos')
  @ApiOperation({ summary: 'Tambah rekening — gerbang withdraw S13 (REQ-FIN-09)' })
  async createBankInfo(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() dto: CreateBankInfoDto,
  ) {
    return this.usersService.createBankInfo(principal.userId, dto);
  }
}
