# ხუთშაბათის პრეზენტაციის გზამკვლევი (Full-Stack Demo)

## ნაბიჯი 1: MongoDB Atlas კონფიგურაცია (1-ჯერადი)
1. გახსენით https://account.mongodb.com/ -> შექმენით უფასო **M0 Cluster**.
2. **Database Access**: შექმენით DB მომხმარებელი და პაროლი.
3. **Network Access**: დაამატეთ თქვენი IP (ან `0.0.0.0/0` პრეზენტაციისა და Render ჰოსთინგისთვის).
4. **Connect → Drivers → Node.js**: დააკოპირეთ connection string.
5. `C:\Users\User\Desktop\portfolio-backend` საქაღალდეში შექმენით `.env` ფაილი:
   ```env
   PORT=3001
   MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
   DB_NAME=Portfolio
   CORS_ORIGIN=*
   ```

## ნაბიჯი 2: ბექენდის და ფრონტენდის გაშვება
ტერმინალი 1 (ბექენდი):
```bash
cd C:\Users\User\Desktop\portfolio-backend
npm start
```

ტერმინალი 2 (ფრონტენდი):
```bash
cd "C:\Users\User\Desktop\backups\ანდრია ციციშვილი - დავალება 2"
npm run dev
```

## ნაბიჯი 3: რა აჩვენოთ პრეზენტაციაზე
1. გახსენით `http://localhost:3000/backend` (**API სტუდიო**) — გამოჩნდება `Connected (Portfolio)`.
2. დააჭირეთ **Seed Demo** ღილაკს — MongoDB-ში ერთ კლიკზე ჩაიწერება საწყისი `User`, `Projects` და `Skills`.
3. დაამატეთ ახალი პროექტი (`POST /api/projects`), შეცვალეთ (`PATCH` / `PUT`) ან წაშალეთ (`DELETE`).
4. გადადით `/projects` გვერდზე — MongoDB-ში დამატებული პროექტი მაშინვე გამოჩნდება პორტფოლიოში!
5. სურვილისამებრ, VS Code / Antigravity-ში **Thunder Client**-ით დაიმპორტეთ `thunder-collection_portfolio.json` და აჩვენეთ HTTP სტატუსები (`200`, `201`, `400`, `404`).
