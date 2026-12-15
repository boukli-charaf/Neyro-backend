import { IsNotEmpty, IsUrl } from 'class-validator';

export class ResolveWebsiteDto {
  @IsNotEmpty()
  @IsUrl()
  url: string;
}
