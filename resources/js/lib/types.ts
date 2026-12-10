export interface User {
    id: number;
    name: string;
    email: string;
    first_name: string | null;
    last_name: string | null;
    class: string | null;
    is_admin: boolean;
}

export interface Tag {
    id: number;
    name: string;
}

export interface Material {
    id: number;
    name: string;
    serial_code: string;
    stock: number;
    created_at: string | null;
}

export type BorrowingStatus =
    | 'pending'
    | 'approved'
    | 'borrowed'
    | 'returned'
    | 'rejected';

export interface Loan {
    id: number;
    created_at: string | null;
    item_name: string;
    serial_code: string | null;
    quantity: number;
    due_date: string | null;
    is_returned: boolean;
    status: BorrowingStatus;
    approved_at: string | null;
    borrowed_at: string | null;
    returned_at: string | null;
    rejected_at: string | null;
    user: User;
    material: Material | null;
    tags: Tag[];
}

export interface StockMovement {
    id: number;
    material: Material | null;
    user: User | null;
    loan_id: number | null;
    direction: 'in' | 'out';
    quantity: number;
    reason: string;
    created_at: string | null;
}

export interface PaginationMeta {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
}

export interface Paginated<T> {
    data: T[];
    meta: PaginationMeta;
}

export interface AuthResponse {
    message: string;
    user: User;
    token: string;
    token_type: string;
}

export type FieldErrors = Record<string, string[]>;
