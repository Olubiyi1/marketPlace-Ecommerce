export interface PaystackInitializeInput {
  email: string;
  amount: number;
  reference: string;
  currency: string;
}

export interface PaystackInitializeResponse {
  status: boolean;
  message: string;
  data: {
    authorization_url: string;
    access_code: string;
    reference: string;
  };
}