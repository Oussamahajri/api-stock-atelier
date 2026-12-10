<?php

namespace App\Http\Requests;

use App\Models\Loan;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateLoanRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $routeLoan = $this->route('loan');
        $loanId = $routeLoan instanceof Loan ? $routeLoan->id : $routeLoan;

        return [
            'item_name' => ['sometimes', 'required', 'string', 'max:255'],
            'serial_code' => [
                'sometimes',
                'required',
                'string',
                'max:255',
                Rule::unique('loans', 'serial_code')->ignore($loanId),
            ],
            'quantity' => ['sometimes', 'required', 'integer', 'min:1'],
            'due_date' => ['sometimes', 'required', 'date'],
            'is_returned' => ['sometimes', 'boolean'],
            'tags' => ['sometimes', 'array'],
            'tags.*' => ['integer', 'exists:tags,id'],
        ];
    }
}
