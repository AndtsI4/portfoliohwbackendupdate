# ანდრია ციციშვილი — Portfolio Backend (Express 5 + MongoDB + Mongoose)

Express.js (v5)-სა და **MongoDB / Mongoose**-ზე აწყობილი RESTful ბექენდ API სრული **CRUD** ოპერაციებით (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`), ძებნით (`?search=`), ფილტრაციით, CORS მხარდაჭერით და ავტომატური ტესტებით 3 კოლექციაზე: **Users**, **Projects** და **Skills**.

ფრონტენდ რეპოზიტორი: **[AndtsI4/portfoliohw](https://github.com/AndtsI4/portfoliohw)**

---

## ⚙️ კონფიგურაცია და გაშვება

1. დააინსტალირეთ დამოკიდებულებები:
   ```bash
   npm install
   ```

2. შექმენით `.env` ფაილი ([.env.example](.env.example)-ის მიხედვით) და ჩასვით თქვენი [MongoDB Atlas](https://account.mongodb.com/) connection string:
   ```env
   PORT=3001
   MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
   DB_NAME=Portfolio
   CORS_ORIGIN=*
   ```

3. გაუშვით სერვერი:
   ```bash
   npm start        # ან npm run dev (--watch რეჟიმში)
   ```

4. საწყისი მონაცემებით ბაზის შევსება:
   ```bash
   npm run seed     # ან POST http://localhost:3001/api/seed
   ```

5. ავტომატური ტესტების გაშვება:
   ```bash
   npm test
   ```

---

## 🗄 Mongoose მოდელები (`models/`)

- **[models/User.js](models/User.js)** (`Users`) — `name`, `position` (სავალდებულო), `age` (`min: 0`), `nameEn`, `handle`, `status`, `location`, `email`, `github`, `academy`, `systemSpecs`, `bio`
- **[models/Project.js](models/Project.js)** (`Projects`) — `category`, `title`, `description` (სავალდებულო), `slug`, `technologies`, `githubUrl`, `highlights`
- **[models/Skill.js](models/Skill.js)** (`Skills`) — `title`, `level` (სავალდებულო), `slug`, `tags`

---

## 📡 API ენდფოინთები

ყველა CRUD რესურსი ხელმისაწვდომია `/api/*` პრეფიქსით (`/api/users`, `/api/projects`, `/api/skills`) და პირდაპირ (`/users`, `/projects`, `/skills`).

| მეთოდი | მისამართი | აღწერა | სტატუსი |
| --- | --- | --- | --- |
| `GET` | `/api/health` | სერვერისა და MongoDB კავშირის სტატუსი + ჩანაწერების რაოდენობა | `200` |
| `POST` | `/api/seed` | საწყისი მონაცემების ჩაწერა MongoDB-ში (`?force=true` განულებისთვის) | `201` / `200` |
| `GET` | `/api/users` | ყველა მომხმარებელი (`?position=...&search=...`) | `200` |
| `GET` | `/api/users/:id` | ერთი მომხმარებელი `_id`-ით | `200` / `400` / `404` |
| `POST` | `/api/users` | ახალი მომხმარებლის დამატება | `201` / `400` |
| `PUT` | `/api/users/:id` | მომხმარებლის სრული ჩანაცვლება (Mongoose ვალიდაციით) | `200` / `400` / `404` |
| `PATCH` | `/api/users/:id` | მომხმარებლის ნაწილობრივი რედაქტირება | `200` / `400` / `404` |
| `DELETE` | `/api/users/:id` | მომხმარებლის წაშლა ბაზიდან | `200` / `400` / `404` |
| `GET/POST/PUT/PATCH/DELETE` | `/api/projects` (`/:id`) | პროექტების სრული CRUD (`?category=...&search=...`) | `200`/`201`/`400`/`404` |
| `GET/POST/PUT/PATCH/DELETE` | `/api/skills` (`/:id`) | უნარების სრული CRUD (`?level=...&search=...`) | `200`/`201`/`400`/`404` |

Thunder Client-ში ტესტირებისთვის დაიმპორტეთ **[thunder-collection_portfolio.json](thunder-collection_portfolio.json)**.

---

## ☁️ ჰოსთინგი (Render)

პროექტში დამატებულია **[render.yaml](render.yaml)** და **[Procfile](Procfile)**:
1. აირჩიეთ **New Blueprint / Web Service** [Render](https://render.com/)-ზე და მიაბით `AndtsI4/portfoliohwbackendupdate`.
2. Environment Variables-ში დაამატეთ `MONGO_URI` (MongoDB Atlas-დან; Atlas Network Access-ში დაუშვით `0.0.0.0/0`).
3. Health Check მისამართი: `/api/health`.
