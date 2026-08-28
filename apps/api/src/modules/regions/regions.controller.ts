import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/auth/public.decorator';
import { ParseBigIntPipe } from '../../common/pipes/parse-bigint.pipe';
import { PrismaService } from '../../infra/prisma/prisma.service';

/**
 * §2.4.2 — reference data for the city -> district cascade on the address form
 * (REQ-ADDR-07).
 *
 * Public by design: a guest fills in an address before ever having an account
 * (REQ-CART-05), so requiring a token here would break the guest cart. The data
 * is a published list of Indonesian administrative areas — there is nothing
 * here that belongs to a user.
 */
@ApiTags('regions')
@Controller('regions')
export class RegionsController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get('cities')
  @ApiOperation({ summary: 'Daftar kota (REQ-ADDR-07)' })
  async listCities() {
    const cities = await this.prisma.city.findMany({
      orderBy: [{ provinceName: 'asc' }, { name: 'asc' }],
    });
    return cities.map((city) => ({
      id: String(city.id),
      name: city.name,
      province_name: city.provinceName,
    }));
  }

  @Public()
  @Get('districts')
  @ApiQuery({ name: 'cityId', required: true })
  @ApiOperation({ summary: 'Daftar kecamatan dalam satu kota (REQ-ADDR-07)' })
  async listDistricts(@Query('cityId', ParseBigIntPipe) cityId: bigint) {
    const districts = await this.prisma.district.findMany({
      where: { cityId },
      orderBy: { name: 'asc' },
    });
    return districts.map((district) => ({
      id: String(district.id),
      city_id: String(district.cityId),
      name: district.name,
    }));
  }
}
