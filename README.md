# ანდრია ციციშვილი — Portfolio Backend (Express 5 + MongoDB + JWT Auth + Gemini AI)

Express.js (v5), **MongoDB / Mongoose**, **bcryptjs**, **JWT (`jsonwebtoken`)** და **`@google/genai` (Gemini)**-ზე აწყობილი RESTful ბექენდ API სრული ავტორიზაციით, **CORS** მხარდაჭერით, დაცული **CRUD** ოპერაციებით (`Users`, `Projects`, `Skills`) და AI ფუნქციონალით.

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
   CLIENT_URL=http://localhost:3000
   CORS_ORIGIN=*
   JWT_SECRET=your_secret_key
   GEMINI_API_KEY=your_gemini_api_key_from_aistudio
   GEMINI_MODEL=gemini-4-neon
   ```

   *(Gemini API Key-ს დაგენერირება შეგიძლიათ [Google AI Studio](https://aistudio.google.com/)-ზე.)*

3. გაუშვით სერვერი:
   ```bash
   npm start        # ან npm run dev
   ```

4. ავტომატური ტესტების გაშვება:
   ```bash
   npm test
   ```

---

## 🔐 ავტორიზაცია (`bcrypt` + `JWT`) და AI (`@google/genai`)

| მეთოდი | მისამართი | აღწერა | წვდომა |
| --- | --- | --- | --- |
| `GET` | `/api/health` | სერვერის, MongoDB-სა და Gemini-ს სტატუსი | საჯარო |
| `POST` | `/api/auth/register` | რეგისტრაცია (`bcryptjs` ჰეშირებით), აბრუნებს JWT `token`-ს | საჯარო |
| `POST` | `/api/auth/login` | შესვლა იმეილით/პაროლით, აბრუნებს JWT `token`-ს | საჯარო |
| `GET` | `/api/auth/me` | მიმდინარე მომხმარებლის წაკითხვა JWT ტოკენით | JWT |
| `POST` | `/api/ai/generate-description` | Gemini-ს მიერ მოკლე აღწერის გენერირება (`title`, `type`) | JWT |
| `POST` | `/api/ai/chat` | Gemini AI ასისტენტი (`prompt`) | JWT |
| `POST` | `/api/seed` | საწყისი დემო მონაცემების ჩაწერა MongoDB-ში | JWT |
| `GET/POST/PUT/PATCH/DELETE` | `/api/users` (`/:id`) | მომხმარებლების CRUD (`?position=...&search=...`) | JWT |
| `GET/POST/PUT/PATCH/DELETE` | `/api/projects` (`/:id`) | პროექტების CRUD (`?category=...&search=...`) | JWT |
| `GET/POST/PUT/PATCH/DELETE` | `/api/skills` (`/:id`) | უნარების CRUD (`?level=...&search=...`) | JWT |

Thunder Client-ისთვის დაიმპორტეთ **[thunder-collection_portfolio.json](thunder-collection_portfolio.json)**.

---

## ☁️ Render.com ჰოსთინგი

1. [MongoDB Atlas](https://account.mongodb.com/) → **Network Access** → დაამატეთ Render-ის IP ან `0.0.0.0/0`, რათა დაფაბლიშებული ბექენდი დაუკავშირდეს ბაზას.
2. [Render.com](https://render.com/) → **New Blueprint / Web Service** → აირჩიეთ `AndtsI4/portfoliohwbackendupdate` (იყენებს [render.yaml](render.yaml)-ს).
3. Environment Variables-ში დაამატეთ `MONGO_URI`, `GEMINI_API_KEY` და (სურვილისამებრ) `CLIENT_URL` (თქვენი Render Static Site-ის URL).
4. Health Check მისამართი: `/api/health`.
