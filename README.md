# ანდრია ციციშვილი — Portfolio Backend (Express 5 + MongoDB + JWT Auth)

Express.js (v5), **MongoDB / Mongoose**, **bcryptjs** და **JWT (jsonwebtoken)**-ზე აწყობილი RESTful ბექენდ API სრული ავტორიზაციით, **CORS** მხარდაჭერითა და დაცული **CRUD** ოპერაციებით (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) 3 კოლექციაზე: **Users**, **Projects** და **Skills**.

ფრონტენდ რეპოზიტორი: **[AndtsI4/portfoliohw](https://github.com/AndtsI4/portfoliohw)**

---

## ⚙️ კონფიგურაცია და გაშვება

1. დააინსტალირეთ დამოკიდებულებები:
   ```bash
   npm install
   ```

2. შექმენით `.env` ფაილი ([.env.example](.env.example)-ის მიხედვით):
   ```env
   PORT=3001
   MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
   DB_NAME=Portfolio
   CORS_ORIGIN=*
   JWT_SECRET=your_secret_key
   ```

3. გაუშვით სერვერი:
   ```bash
   npm start        # ან npm run dev
   ```

4. ავტომატური ტესტების გაშვება:
   ```bash
   npm test
   ```

---

## 🔐 ავტორიზაცია და რეგისტრაცია (`bcrypt` + `JWT`)

| მეთოდი | მისამართი | აღწერა | წვდომა |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | მომხმარებლის რეგისტრაცია (`bcryptjs` ჰეშირებით), აბრუნებს `token`-ს | საჯარო |
| `POST` | `/api/auth/login` | შესვლა იმეილით და პაროლით, აბრუნებს JWT `token`-ს | საჯარო |
| `GET` | `/api/auth/me` | მიმდინარე მომხმარებლის წაკითხვა JWT ტოკენით | JWT (`Bearer`) |

---

## 📡 დაცული API ენდფოინთები (მოითხოვს `Authorization: Bearer <token>`)

| მეთოდი | მისამართი | აღწერა | სტატუსი |
| --- | --- | --- | --- |
| `GET` | `/api/health` | სერვერისა და MongoDB კავშირის სტატუსი | საჯარო (`200`) |
| `POST` | `/api/seed` | საწყისი დემო მონაცემების ჩაწერა MongoDB-ში | JWT (`201` / `401`) |
| `GET/POST/PUT/PATCH/DELETE` | `/api/users` (`/:id`) | მომხმარებლების CRUD (`?position=...&search=...`) | JWT (`200`/`201`/`401`) |
| `GET/POST/PUT/PATCH/DELETE` | `/api/projects` (`/:id`) | პროექტების CRUD (`?category=...&search=...`) | JWT (`200`/`201`/`401`) |
| `GET/POST/PUT/PATCH/DELETE` | `/api/skills` (`/:id`) | უნარების CRUD (`?level=...&search=...`) | JWT (`200`/`201`/`401`) |

Thunder Client-ში ტესტირებისთვის დაიმპორტეთ **[thunder-collection_portfolio.json](thunder-collection_portfolio.json)**.
