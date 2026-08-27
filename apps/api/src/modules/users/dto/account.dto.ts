import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Matches,
} from 'class-validator';

export class UpdateProfileDto {
  /**
   * `full_name` only, deliberately. Email and phone are verified contacts;
   * changing either re-triggers verification (REQ-AUTH-02), so each has its own
   * flow and neither is accepted here (§2.4.1).
   */
  @ApiProperty({ example: 'Budi Santoso' })
  @IsString()
  @IsNotEmpty({ message: 'Nama lengkap wajib diisi.' })
  @Length(1, 255)
  full_name!: string;
}

export class CreateAddressDto {
  @ApiPropertyOptional({ example: 'Rumah' })
  @IsOptional()
  @IsString()
  @Length(1, 100)
  label?: string;

  @ApiProperty({ example: 'Budi Santoso' })
  @IsString()
  @IsNotEmpty()
  @Length(1, 255)
  recipient_name!: string;

  @ApiProperty({ example: '081234567890' })
  @IsString()
  @Matches(/^\+?[\d\s-]{9,20}$/, { message: 'Format nomor telepon tidak valid.' })
  recipient_phone!: string;

  @ApiProperty({ example: 'Jl. Kemang Raya No. 45, RT 03/RW 05' })
  @IsString()
  @IsNotEmpty()
  address_line!: string;

  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  district_id!: number;

  @ApiPropertyOptional({ example: '12730' })
  @IsOptional()
  @IsString()
  @Length(1, 10)
  postal_code?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  is_primary?: boolean;
}

export class UpdateAddressDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(1, 100)
  label?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(1, 255)
  recipient_name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Matches(/^\+?[\d\s-]{9,20}$/, { message: 'Format nomor telepon tidak valid.' })
  recipient_phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  address_line?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  district_id?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(1, 10)
  postal_code?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  is_primary?: boolean;
}

export class CreateBankInfoDto {
  @ApiProperty({ example: 'BCA' })
  @IsString()
  @IsNotEmpty({ message: 'Nama bank wajib diisi.' })
  @Length(1, 100)
  bank_name!: string;

  @ApiProperty({ example: '1234567890' })
  @IsString()
  @IsNotEmpty({ message: 'Nomor rekening wajib diisi.' })
  @Length(1, 50)
  account_number!: string;

  @ApiProperty({ example: 'Budi Santoso' })
  @IsString()
  @IsNotEmpty({ message: 'Nama pemilik rekening wajib diisi.' })
  @Length(1, 255)
  account_holder_name!: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  is_primary?: boolean;
}
