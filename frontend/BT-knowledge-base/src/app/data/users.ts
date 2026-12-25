export type UserRole = 'reader' | 'editor' | 'admin';
export type UserStatus = 'active' | 'invited' | 'disabled';

export interface AppUser {
  id: string;
  name: string;
  email: string;
  department: string;
  role: UserRole;
  status: UserStatus;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  reader: 'Читатель',
  editor: 'Редактор',
  admin: 'Администратор',
};

export const ROLE_PLURALS: Record<UserRole, string> = {
  reader: 'Читатели',
  editor: 'Редакторы',
  admin: 'Администраторы',
};

export const STATUS_LABELS: Record<UserStatus, string> = {
  active: 'Активен',
  invited: 'Приглашён',
  disabled: 'Отключён',
};

/** Мок-данные сотрудников для экрана «Пользователи» */
export const MOCK_USERS: AppUser[] = [
  {
    id: 'u-1',
    name: 'Алексей Ковалёв',
    email: 'a.kovalev@blacktyres.ru',
    department: 'Информационные технологии',
    role: 'admin',
    status: 'active',
  },
  {
    id: 'u-2',
    name: 'Анна Соколова',
    email: 'a.sokolova@blacktyres.ru',
    department: 'Отдел контента',
    role: 'editor',
    status: 'active',
  },
  {
    id: 'u-3',
    name: 'Игорь Верещагин',
    email: 'i.vereshchagin@blacktyres.ru',
    department: 'Отдел контента',
    role: 'editor',
    status: 'active',
  },
  {
    id: 'u-4',
    name: 'Мария Лебедева',
    email: 'm.lebedeva@blacktyres.ru',
    department: 'Бухгалтерия',
    role: 'reader',
    status: 'active',
  },
  {
    id: 'u-5',
    name: 'Ольга Гринёва',
    email: 'o.grineva@blacktyres.ru',
    department: 'Отдел кадров',
    role: 'reader',
    status: 'invited',
  },
  {
    id: 'u-6',
    name: 'Сергей Тихонов',
    email: 's.tikhonov@blacktyres.ru',
    department: 'Склад',
    role: 'reader',
    status: 'active',
  },
  {
    id: 'u-7',
    name: 'Павел Орлов',
    email: 'p.orlov@blacktyres.ru',
    department: 'Отдел логистики',
    role: 'reader',
    status: 'disabled',
  },
  {
    id: 'u-8',
    name: 'Елена Ким',
    email: 'e.kim@blacktyres.ru',
    department: 'Контрольно‑ревизионный отдел',
    role: 'reader',
    status: 'active',
  },
  {
    id: 'u-9',
    name: 'Артём Белов',
    email: 'a.belov@blacktyres.ru',
    department: 'Информационные технологии',
    role: 'editor',
    status: 'active',
  },
];
