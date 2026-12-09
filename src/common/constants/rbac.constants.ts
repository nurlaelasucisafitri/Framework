// Daftar action & subject yang DIDUKUNG backend.
// Permission di database hanya boleh memakai nilai-nilai ini.
export const SUPPORTED_ACTIONS = ['manage', 'create', 'read', 'update', 'delete'] as const;
export const SUPPORTED_SUBJECTS = [
  'all',
  'Book',
  'Author',
  'BookAuthor',
  'Category',
  'Publisher',
  'Customer',
  'CustomerAddress',
  'Order',
  'Payment',
  'Shipment',
  'User',
  'Role',
  'Permission',
] as const;

export type AppAction = (typeof SUPPORTED_ACTIONS)[number];
export type AppSubject = (typeof SUPPORTED_SUBJECTS)[number];

// satu-satunya placeholder yang boleh dipakai di kolom conditions
export const USER_ID_PLACEHOLDER = '$user.id';