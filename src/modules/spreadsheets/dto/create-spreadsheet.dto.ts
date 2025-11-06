import { IsNotEmpty, IsString } from 'class-validator';

export class CreateSpreadsheetDto {
  @IsString()
  @IsNotEmpty()
  spreadsheetId: string;
}
