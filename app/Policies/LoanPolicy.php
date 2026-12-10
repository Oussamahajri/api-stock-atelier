<?php

namespace App\Policies;

use App\Models\Loan;
use App\Models\User;

class LoanPolicy
{
    /**
     * Determine whether the user can list borrowing records.
     */
    public function viewAny(User $user): bool
    {
        return true;
    }

    /**
     * Determine whether the user can view a borrowing record.
     */
    public function view(User $user, Loan $loan): bool
    {
        return $loan->user_id === $user->id;
    }

    /**
     * Determine whether the user can create a legacy loan record.
     */
    public function create(User $user): bool
    {
        return ! $user->is_admin;
    }

    /**
     * Determine whether the user can update a legacy loan record.
     */
    public function update(User $user, Loan $loan): bool
    {
        return $loan->user_id === $user->id && ! $loan->isMaterialRequest();
    }

    /**
     * Determine whether the user can delete a legacy loan record.
     */
    public function delete(User $user, Loan $loan): bool
    {
        return $loan->user_id === $user->id && ! $loan->isMaterialRequest();
    }

    /**
     * Determine whether the user can return a legacy loan record.
     */
    public function markAsReturned(User $user, Loan $loan): bool
    {
        return $loan->user_id === $user->id && ! $loan->isMaterialRequest();
    }

    /**
     * Determine whether the user can view every borrowing record.
     */
    public function viewAll(User $user): bool
    {
        return $user->is_admin;
    }

    /**
     * Determine whether the user can approve a borrowing request.
     */
    public function approve(User $user, Loan $loan): bool
    {
        return $user->is_admin && $loan->isMaterialRequest();
    }

    /**
     * Determine whether the user can reject a borrowing request.
     */
    public function reject(User $user, Loan $loan): bool
    {
        return $user->is_admin && $loan->isMaterialRequest();
    }

    /**
     * Determine whether the user can confirm a material return.
     */
    public function return(User $user, Loan $loan): bool
    {
        return $user->is_admin && $loan->isMaterialRequest();
    }
}
