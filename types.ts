
export interface Account {
  id: string;
  siteName: string;
  username: string;
  password: string;
  email: string;
  twoFactorSecret: string;
  tags: string[];
  createdAt: number;
}

export interface VaultData {
  accounts: Account[];
  version: string;
}

export enum ViewState {
  LOCKED = 'LOCKED',
  SETUP = 'SETUP',
  UNLOCKED = 'UNLOCKED'
}
