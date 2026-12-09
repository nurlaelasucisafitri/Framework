import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'is_public';

// Tandai endpoint yang boleh diakses tanpa login (katalog publik)
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);