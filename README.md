# API Stock Atelier

A complete RESTful API for managing equipment and tool loans in a university laboratory, workshop, or maker space. Built with Laravel 13 and Laravel Sanctum, it supports user registration, token authentication, loan CRUD, returning loans, tag management, loan-tag associations, search, filtering, and pagination.

## Technologies

- PHP 8.3 or higher (verified with PHP 8.3.33)
- Laravel 13 (verified with Laravel Framework 13.44.1)
- Laravel Sanctum 4.5 for API token authentication
- Composer 2 (verified with Composer 2.9.5)
- MySQL/MariaDB via XAMPP (verified with MariaDB 10.4.32)
- PHPUnit 12 for feature tests
- Laravel Pint for formatting
- Node.js LTS/npm are installed but not required for this API-only project

## Environment notes

The project uses the working PHP 8.3 binary installed via WinGet. If `php` on your PATH resolves to a blocked Laravel Herd binary, use the full PHP path:

```powershell
$php = 'C:\Users\LENOVO\AppData\Local\Microsoft\WinGet\Packages\PHP.PHP.8.3_Microsoft.Winget.Source_8wekyb3d8bbwe\php.exe'
& $php artisan --version
```

The commands below use `php` for readability. Substitute `& $php` when needed.

## Installation

The project was created directly in `C:\Users\LENOVO\Desktop\project\api-stock-atelier`. To reinstall from scratch elsewhere:

```powershell
composer create-project laravel/laravel:"^13.0" api-stock-atelier
cd api-stock-atelier
composer install
copy .env.example .env
php artisan key:generate
```

Already-installed tools were not reinstalled during development.

## Database configuration

Start XAMPP MySQL/MariaDB, then create the application database if it does not exist:

```powershell
& 'C:\xampp\mysql\bin\mysql.exe' -u root -e "CREATE DATABASE IF NOT EXISTS api_stock_atelier CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

Configure `.env`:

```dotenv
APP_NAME="API Stock Atelier"
APP_ENV=local
APP_KEY=base64:...
APP_DEBUG=true
APP_URL=http://127.0.0.1:8000

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=api_stock_atelier
DB_USERNAME=root
DB_PASSWORD=
```

> This XAMPP setup uses the default `root` user with an empty password. Change these credentials for any shared or production environment.

## Migrations and seeders

```powershell
php artisan migrate --force
php artisan db:seed --force
```

To rebuild the database from scratch:

```powershell
php artisan migrate:fresh --seed --force
```

Seeded data includes:

- 3 users: `student1@example.com`, `student2@example.com`, `technician@example.com`
- 5 tags: Electronics, Hand Tools, Safety, Computing, Measurement
- 10 loans with different quantities, due dates, returned states, and tag associations
- Password for all seeded users: `password`

## Start the server

```powershell
php artisan serve --host=127.0.0.1 --port=8000
```

Base API URL: `http://127.0.0.1:8000/api`

## Authentication

Register and login return a Sanctum API token. Send it on protected routes as:

```http
Authorization: Bearer <token>
POST /api/register
Content-Type: application/json

{
  "name": "New Student",
  "email": "new.student@example.com",
  "password": "password123",
  "password_confirmation": "password123"
}
```

Expected `201 Created`:

```json
{
  "message": "Registration successful.",
  "user": { "id": 4, "name": "New Student" },
  "token": "1|aBcDeF...",
  "token_type": "Bearer"
}
```

```http
POST /api/login
Content-Type: application/json

{
  "email": "student1@example.com",
  "password": "password"
}
```

Expected `200 OK`:

```json
{
  "message": "Login successful.",
  "user": { "id": 1, "name": "Student One" },
  "token": "2|zYxCbA...",
  "token_type": "Bearer"
}
```

```http
POST /api/logout
Authorization: Bearer <token>
```

Expected `200 OK`:

```json
{ "message": "Logged out successfully." }
```

The token shown in register/login responses is displayed only once. Passwords are hashed, and Sanctum stores only hashed tokens.

## API endpoints

All endpoints below are under `/api`. All routes except `POST /register` and `POST /login` require `auth:sanctum`.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/register` | Register a new user |
| POST | `/login` | Authenticate and issue a token |
| POST | `/logout` | Revoke the current token |
| GET | `/loans` | List the authenticated user's loans with tags and pagination |
| GET | `/loans/{id}` | Show one of the authenticated user's loans |
| POST | `/loans` | Create a loan for the authenticated user |
| PUT/PATCH | `/loans/{id}` | Update one of the authenticated user's loans |
| DELETE | `/loans/{id}` | Delete one of the authenticated user's loans |
| PATCH | `/loans/{id}/return` | Mark a loan as returned |
| GET | `/tags` | List all tags |
| POST | `/tags` | Create a tag |
| GET | `/tags/{id}` | Show a tag |
| PUT/PATCH | `/tags/{id}` | Update a tag |
| DELETE | `/tags/{id}` | Delete a tag |

### Loan list query parameters

| Parameter | Rules | Example |
|---|---|---|
| `search` | optional string, matches `item_name` | `?search=Laptop` |
| `is_returned` | optional `true`, `false`, `1`, or `0` | `?is_returned=false` |
| `per_page` | optional integer 1–100, default 15 | `?per_page=10` |

## Response format

Successful single-resource responses are wrapped in `data`. Paginated list responses include `data`, `links`, and `meta`. Validation errors use Laravel's standard structure:

```json
{
  "message": "The serial code has already been taken.",
  "errors": {
    "serial_code": ["The serial code has already been taken."]
  }
}
```

## Loans API examples

### List loans

```http
GET /api/loans?search=Laptop&is_returned=false&per_page=10
Authorization: Bearer <token>
```

Expected `200 OK` (abbreviated):

```json
{
  "data": [
    {
      "id": 1,
      "item_name": "Laptop Dell",
      "serial_code": "LAP-001",
      "quantity": 2,
      "due_date": "2026-12-10",
      "is_returned": false,
      "user": { "id": 1, "name": "Student One" },
      "tags": [{ "id": 1, "name": "Electronics" }]
    }
  ],
  "links": { "first": "...", "last": "...", "prev": null, "next": null },
  "meta": { "current_page": 1, "per_page": 10, "total": 1 }
}
```

### Show a loan

```http
GET /api/loans/1
Authorization: Bearer <token>
```

Expected `200 OK` with the same `data` shape as above.

### Create a loan

```http
POST /api/loans
Authorization: Bearer <token>
Content-Type: application/json

{
  "item_name": "Oscilloscope",
  "serial_code": "OSC-101",
  "quantity": 2,
  "due_date": "2026-12-20",
  "is_returned": false,
  "tags": [1, 3]
}
```

Expected `201 Created`:

```json
{
  "data": {
    "id": 11,
    "item_name": "Oscilloscope",
    "serial_code": "OSC-101",
    "quantity": 2,
    "due_date": "2026-12-20",
    "is_returned": false,
    "user": { "id": 1, "name": "Student One" },
    "tags": [
      { "id": 1, "name": "Electronics" },
      { "id": 3, "name": "Measurement" }
    ]
  }
}
```

### Update a loan

```http
PUT /api/loans/11
Authorization: Bearer <token>
Content-Type: application/json

{
  "item_name": "Oscilloscope Rigol",
  "serial_code": "OSC-101",
  "quantity": 3,
  "due_date": "2026-12-25",
  "tags": [3]
}
```

Expected `200 OK` with the updated loan in `data`. The current loan ID is ignored during `serial_code` uniqueness validation. When `tags` is provided, associations are synchronized with `sync()`.

### Mark as returned

```http
PATCH /api/loans/11/return
Authorization: Bearer <token>
```

Expected `200 OK`:

```json
{
  "data": {
    "id": 11,
    "item_name": "Oscilloscope Rigol",
    "serial_code": "OSC-101",
    "quantity": 3,
    "due_date": "2026-12-25",
    "is_returned": true,
    "user": { "id": 1, "name": "Student One" },
    "tags": [{ "id": 3, "name": "Measurement" }]
  }
}
```

Returning an already returned loan produces `422 Unprocessable Entity` with message `This loan has already been returned.`

### Delete a loan

```http
DELETE /api/loans/11
Authorization: Bearer <token>
```

Expected `204 No Content` with an empty body.

## Tags API examples

### List tags

```http
GET /api/tags
Authorization: Bearer <token>
```

Expected `200 OK`:

```json
{
  "data": [
    { "id": 1, "name": "Computing" },
    { "id": 2, "name": "Electronics" },
    { "id": 3, "name": "Hand Tools" }
  ]
}
```

### Create a tag

```http
POST /api/tags
Authorization: Bearer <token>
Content-Type: application/json

{ "name": "Robotics" }
```

Expected `201 Created`:

```json
{ "data": { "id": 6, "name": "Robotics" } }
```

### Show a tag

```http
GET /api/tags/6
Authorization: Bearer <token>
```

Expected `200 OK`: `{"data":{"id":6,"name":"Robotics"}}`

### Update a tag

```http
PUT /api/tags/6
Authorization: Bearer <token>
Content-Type: application/json

{ "name": "Advanced Robotics" }
```

Expected `200 OK`: `{"data":{"id":6,"name":"Advanced Robotics"}}`

### Delete a tag

```http
DELETE /api/tags/6
Authorization: Bearer <token>
```

Expected `204 No Content`. Existing loan-tag associations are removed by foreign key cascades; loans are not deleted.

## Validation rules

### Registration

| Field | Rules |
|---|---|
| `name` | required, string, max 255 |
| `email` | required, valid email, max 255, unique in `users` |
| `password` | required, confirmed, min 8 characters |

### Loans

| Field | Rules |
|---|---|
| `item_name` | required, string, max 255 |
| `serial_code` | required, string, max 255, unique in `loans` |
| `quantity` | required, integer, min 1 |
| `due_date` | required, valid date |
| `is_returned` | sometimes, boolean |
| `tags` | sometimes, array |
| `tags.*` | integer, existing tag ID |

Update requests use the same rules as optional fields and ignore the current loan when validating `serial_code`.

### Tags

| Field | Rules |
|---|---|
| `name` | required, string, max 255, unique in `tags` |

## Status codes

| Code | Meaning |
|---|---|
| 200 | OK |
| 201 | Created |
| 204 | No Content |
| 401 | Unauthorized — missing or invalid token |
| 403 | Forbidden — loan belongs to another user |
| 404 | Not Found — invalid ID |
| 422 | Validation error or invalid operation |
| 500 | Internal server error |

## Postman testing

1. Create a Postman environment with:
   - `base_url` = `http://127.0.0.1:8000/api`
   - `token` = value copied from register/login response
2. For protected requests, set Authorization to `Bearer {{token}}` or add header `Authorization: Bearer {{token}}`.
3. Suggested request order:
   - Register → Login → Logout
   - List tags → Create tag → Show tag → Update tag → Delete tag
   - Create loan with tags → List loans → Show loan → Update loan → Mark returned → Delete loan
4. Negative scenarios to test:
   - Missing token: expect `401`
   - Another user's loan ID: expect `403`
   - Missing loan/tag ID: expect `404`
   - Duplicate `serial_code`: expect `422`
   - Non-existing tag ID in `tags`: expect `422`
   - Quantity `0` or invalid `due_date`: expect `422`
   - Returning an already returned loan: expect `422`

## Automated tests

```powershell
php artisan test --compact
```

The suite contains 32 feature tests covering authentication, ownership, validation, search/filtering, pagination, CRUD, tag synchronization, cascade behavior, and error responses.

## Project structure

```text
app/
  Http/Controllers/Api/   AuthController, LoanController, TagController
  Http/Requests/          RegisterRequest, LoginRequest, loan/tag requests
  Http/Resources/         LoanResource, TagResource, UserResource
  Models/                 User, Loan, Tag with Eloquent relationships
database/
  factories/              UserFactory, LoanFactory, TagFactory
  migrations/             users, loans, tags, loan_tag, personal_access_tokens
  seeders/                DatabaseSeeder, UserSeeder, TagSeeder, LoanSeeder
routes/api.php            All API routes
tests/Feature/            AuthApiTest, LoanApiTest, TagApiTest
```

## Security and code quality notes

- Passwords are hashed with Laravel's `hashed` cast; API tokens are hashed by Sanctum.
- Users can only access loans where `loans.user_id` matches the authenticated user; violations return `403`.
- Eloquent relationships use `belongsToMany` with `sync()` for tag association management.
- List/show queries eager-load `user` and `tags` to avoid N+1 queries.
- Loan create/update operations that touch the pivot table run inside database transactions.
- All incoming data passes through Form Requests; sensitive fields are excluded from resources.
- `quantity` is an unsigned integer column and is validated with `min:1`.
- `serial_code` and tag `name` have database unique constraints in addition to validation rules.

## Troubleshooting

- **Herd PHP blocked by Device Guard:** use the full WinGet PHP 8.3 path shown in *Environment notes*.
- **MySQL connection refused:** start XAMPP MySQL/MariaDB before running migrations, seeders, or the API.
- **`php artisan db:show` fails:** Laravel 13's command reads `performance_schema.session_status`, which this XAMPP MariaDB 10.4 build does not provide. Use `php artisan migrate:status` instead; it does not affect the API.
- **401 with Postman after login:** make sure the header is exactly `Authorization: Bearer <token>` and the token is not expired or revoked.
