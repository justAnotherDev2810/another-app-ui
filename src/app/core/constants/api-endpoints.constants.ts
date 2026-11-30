import { environment } from '../../../environments/environment';

const BASE_USER_URL = environment.userApiUrl;
const BASE_EXPENSE_URL = environment.expenseApiUrl;
const BASE_CATEGORY_URL = environment.categoryApiUrl;

export const API_ENDPOINTS = {
    USERS: {
        BASE: `${BASE_USER_URL}/all`,
        CREATE_USER: `${BASE_USER_URL}/createUser`,
        BY_ID: (id: string) => `${BASE_USER_URL}/getById/${id}`,
        MODIFY_ID: (id: string) => `${BASE_USER_URL}/modify/${id}`,
        DELETE_ID: (id: string) => `${BASE_USER_URL}/delete/${id}`,
    },
    PROFILE: {
        BY_ID: (id: string) => `${BASE_USER_URL}/profile/${id}`,
    },
    // Inside API_ENDPOINTS constant object
    CATEGORIES: {
        BASE: `${BASE_CATEGORY_URL}/all`,
        CREATE: `${BASE_CATEGORY_URL}/create`,
        UPDATE: (id: number, name: string) => `${BASE_CATEGORY_URL}/update/${id}?name=${name}`,
        DELETE: (id: number) => `${BASE_CATEGORY_URL}/delete/${id}`,
    },
    EXPENSES: {
        BASE: `${BASE_EXPENSE_URL}/all`,
        CREATE: `${BASE_EXPENSE_URL}/create`,
        UPDATE: (id: number) => `${BASE_EXPENSE_URL}/update/${id}`,
        DELETE: (id: number) => `${BASE_EXPENSE_URL}/delete/${id}`,
        TOTAL: `${BASE_EXPENSE_URL}/total`
    }
} as const;