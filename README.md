# ანდრია ციციშვილი — Portfolio Backend (Express.js + MongoDB + Mongoose)

Express.js (v5)-სა და **MongoDB / Mongoose**-ზე აწყობილი RESTful ბექენდ API სრული **CRUD** ოპერაციებით (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) 3 კოლექციაზე: **Users**, **Projects** და **Skills**.

---

## ⚙️ კონფიგურაცია და გაშვება

1. დააინსტალირეთ დამოკიდებულებები:
   ```bash
   npm install
   ```

2. შექმენით `.env` ფაილი (`.env.example`-ის მიხედვით) და ჩასვით თქვენი MongoDB Atlas connection string:
   ```env
   PORT=3001
   MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
   DB_NAME=Portfolio
   ```

3. (არასავალდებულო) საწყისი მონაცემებით ბაზის შევსება:
   ```bash
   npm run seed
   ```

4. სერვერის გაშვება:
   ```bash
   npm start
   ```

---

## 🗄 Mongoose მოდელები (`models/`)

- **[models/User.js](models/User.js)** (`Users` ქოლექშენი) — `name`, `nameEn`, `handle`, `age`, `position`, `status`, `location`, `email`, `github`, `academy`, `systemSpecs`, `bio`
- **[models/Project.js](models/Project.js)** (`Projects` ქოლექშენი) — `slug`, `category`, `title`, `description`, `technologies`, `githubUrl`, `highlights`
- **[models/Skill.js](models/Skill.js)** (`Skills` ქოლექშენი) — `slug`, `title`, `level`, `tags`

---

## 📡 API ენდფოინთები (MongoDB CRUD)

ყველა რესურსი ხელმისაწვდომია როგორც `/api/*` პრეფიქსით, ასევე პირდაპირ (`/users`, `/projects`, `/skills`).

### 1. მომხმარებლები (`/api/users`)
| მეთოდი | მისამართი | აღწერა | სტატუსი |
| --- | --- | --- | --- |
| `GET` | `/api/users` (`?position=...`) | ყველა მომხმარებლის წამოღება MongoDB-დან | `200 OK` |
| `GET` | `/api/users/:id` | ერთი მომხმარებლის წამოღება `_id`-ით | `200` / `400` / `404` |
| `POST` | `/api/users` | ახალი მომხმარებლის შექმნა (`name`, `position` სავალდებულოა) | `201` / `400` |
| `PUT` | `/api/users/:id` | მომხმარებლის სრული განახლება Mongoose ვალიდაციით | `200` / `400` / `404` |
| `PATCH` | `/api/users/:id` | მომხმარებლის ნაწილობრივი რედაქტირება | `200` / `400` / `404` |
| `DELETE` | `/api/users/:id` | მომხმარებლის წაშლა ბაზიდან | `200` / `400` / `404` |

### 2. პროექტები (`/api/projects`)
| მეთოდი | მისამართი | აღწერა | სტატუსი |
| --- | --- | --- | --- |
| `GET` | `/api/projects` (`?category=web\|algo\|hardware`) | პროექტების წამოღება MongoDB-დან | `200 OK` |
| `GET` | `/api/projects/:id` | ერთი პროექტის წამოღება `_id`-ით | `200` / `400` / `404` |
| `POST` | `/api/projects` | ახალი პროექტის შექმნა (`title`, `category`, `description` სავალდებულოა) | `201` / `400` |
| `PUT` | `/api/projects/:id` | პროექტის სრული განახლება | `200` / `400` / `404` |
| `PATCH` | `/api/projects/:id` | პროექტის ნაწილობრივი რედაქტირება | `200` / `400` / `404` |
| `DELETE` | `/api/projects/:id` | პროექტის წაშლა ბაზიდან | `200` / `400` / `404` |

### 3. ტექნიკური უნარები (`/api/skills`)
| მეთოდი | მისამართი | აღწერა | სტატუსი |
| --- | --- | --- | --- |
| `GET` | `/api/skills` (`?level=...`) | უნარების წამოღება MongoDB-დან | `200 OK` |
| `GET` | `/api/skills/:id` | ერთი უნარის წამოღება `_id`-ით | `200` / `400` / `404` |
| `POST` | `/api/skills` | ახალი უნარის შექმნა (`title`, `level` სავალდებულოა) | `201` / `400` |
| `PUT` | `/api/skills/:id` | უნარის სრული განახლება | `200` / `400` / `404` |
| `PATCH` | `/api/skills/:id` | უნარის ნაწილობრივი რედაქტირება | `200` / `400` / `404` |
| `DELETE` | `/api/skills/:id` | უნარის წაშლა ბაზიდან | `200` / `400` / `404` |

---

## 🛠 ტექნოლოგიები
- **Node.js** & **Express.js 5**
- **MongoDB Atlas** & **Mongoose 9**
- **dotenv** გარემოს ცვლადებისთვის (`.env`)
- Request Logging Middleware, `ValidationError`, `CastError` და HTTP სტატუს კოდების დამუშავება
