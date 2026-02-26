# AI Smart Virtual Teaching Board
## Complete Setup Guide for New Laptop (Zero to Running)

---

## STEP 1: Install Node.js (Required - Do This First)

1. Go to: https://nodejs.org
2. Download **LTS version** (green button)
3. Run the installer - click Next → Next → Install
4. After install, open **Command Prompt** (press Win+R, type `cmd`, press Enter)
5. Type this and press Enter:
   ```
   node --version
   ```
   You should see something like: v20.x.x
6. Also check npm:
   ```
   npm --version
   ```
   You should see: 10.x.x

---

## STEP 2: Install Git

1. Go to: https://git-scm.com/download/win
2. Download and run installer
3. Keep all defaults, click Next until installed
4. Verify:
   ```
   git --version
   ```

---

## STEP 3: Download / Copy This Project

If you have the zip file, extract it to a folder like:
```
C:\Users\YourName\Desktop\smart-board\
```

Or open Command Prompt and navigate to where you extracted:
```
cd Desktop\smart-board
```

---

## STEP 4: Install Backend Dependencies

In Command Prompt, go to backend folder:
```
cd backend
npm install
```
Wait for it to finish (1-2 minutes)
 node scripts/setupDB.js
  npm start  

---

## STEP 5: Install Frontend Dependencies

Open a NEW Command Prompt window, go to frontend:
```
cd Desktop\smart-board\frontend
npm install
```
Wait for it to finish (2-3 minutes)

---

## STEP 6: Setup Database

In the backend Command Prompt:
```
node scripts/setupDB.js
```
You should see: "Database created successfully!"

---

## STEP 7: Start Backend Server

In backend Command Prompt:
```
npm start
```
You should see:
```
Server running on http://localhost:5000
Database connected!
```

---

## STEP 8: Start Frontend

In frontend Command Prompt:
```
npm start
```
Browser will automatically open: http://localhost:3000

---

## STEP 9: Allow Camera Permission

When browser asks for camera permission → Click **Allow**

---

## STEP 10: Use the App

1. Register a new account
2. Login
3. Click "Start Class"
4. Show your hand to the camera
5. Use gestures to draw!

---

## STUDENT ACCESS (Local Network)

Students on same WiFi can access:
```
http://YOUR_IP_ADDRESS:3000/student
```
Find your IP: Open cmd → type `ipconfig` → look for IPv4 Address
