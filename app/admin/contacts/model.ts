export type AdminContact = {
  id: number;
  user_id: string;
  email: string;
  category: string;
  message: string;
  created_at: string;
};

export type AdminContactsResponse = {
  contacts: AdminContact[];
};
