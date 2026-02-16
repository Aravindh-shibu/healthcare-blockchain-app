# Healthcare Blockchain - Deploy in 5 Minutes

## STEP 1: Download & Extract
1. Download the `healthcare-blockchain-minimal.zip` file
2. Right-click → Extract All (or double-click on Mac)
3. You now have a folder called `healthcare-blockchain-minimal`

---

## STEP 2: Open in Git/GitHub Desktop

### Option A: Using GitHub Desktop (Easiest)
1. Open **GitHub Desktop** app
2. Click **File** → **Clone Repository**
3. Click **URL** tab
4. Paste: `https://github.com/YOUR-USERNAME/healthcare-blockchain-app`
5. Click **Clone**
6. Wait for download to complete

### Option B: Using Git Command Line
1. Open **Terminal** (Mac/Linux) or **Command Prompt** (Windows)
2. Navigate to where you want the project:
   ```
   cd Desktop
   ```
3. Clone the repository:
   ```
   git clone https://github.com/YOUR-USERNAME/healthcare-blockchain-app
   ```
4. Enter the folder:
   ```
   cd healthcare-blockchain-app
   ```

---

## STEP 3: Install Dependencies
1. Open **Terminal/Command Prompt** in the project folder
2. Run this command:
   ```
   npm install
   ```
   (Wait 2-3 minutes for installation)

---

## STEP 4: Start the App Locally
1. In the same Terminal, run:
   ```
   npm run dev
   ```
2. You should see:
   ```
   ➜  Local:   http://localhost:3000/
   ```
3. Open your browser and go to: `http://localhost:3000/`
4. **Your app is now running!** ✅

---

## STEP 5: Deploy to Netlify (Free Hosting)

### 5A: Create Netlify Account
1. Go to https://netlify.com
2. Click **Sign up**
3. Choose **GitHub** and authorize

### 5B: Deploy Your Project
1. In Netlify, click **New site from Git**
2. Select **GitHub**
3. Find and select `healthcare-blockchain-app`
4. Click **Deploy**
5. Wait 2-3 minutes for deployment
6. Your site is now **LIVE** at a URL like: `https://your-site-name.netlify.app`

### 5C: Share Your Link
- Copy the URL from Netlify
- Share with anyone - they can access your app!

---

## STEP 6: Demo the App

### Create a Medical Record
1. Go to **Provider Dashboard**
2. Fill in:
   - Patient ID: `P001`
   - Record Type: `Diagnosis`
   - Title: `Hypertension`
   - Medical Data: `{"severity": "mild"}`
3. Click **Create Record**
4. ✅ Record created and hashed!

### Grant Access
1. Go to **Access Control**
2. Select the record you created
3. Choose a user
4. Click **Grant Access**
5. ✅ Permission granted!

### Verify Blockchain
1. Go to **Blockchain**
2. Select your record
3. Click **Verify**
4. ✅ Record verified as authentic!

### View Audit Logs
1. Go to **Audit Logs**
2. See all actions logged
3. Filter by action or date
4. ✅ Complete activity history!

---

## Quick Reference

| Action | Command |
|--------|---------|
| Install | `npm install` |
| Start locally | `npm run dev` |
| Build for production | `npm run build` |
| Deploy | Push to GitHub → Netlify auto-deploys |

---

## Troubleshooting

### "npm: command not found"
- Install Node.js from https://nodejs.org
- Restart Terminal/Command Prompt

### "Port 3000 already in use"
- Kill the process or use different port:
  ```
  npm run dev -- --port 3001
  ```

### App won't load
- Check you're at `http://localhost:3000`
- Check Terminal for error messages
- Try: `npm install` again

---

## What's Included

✅ Complete blockchain implementation  
✅ Medical record management  
✅ Access control system  
✅ Audit logging  
✅ Blockchain verification  
✅ Professional UI  
✅ Ready to deploy  

---

## Next Steps

1. ✅ Download and extract zip
2. ✅ Clone to GitHub Desktop
3. ✅ Run `npm install`
4. ✅ Run `npm run dev`
5. ✅ Test locally at http://localhost:3000
6. ✅ Deploy to Netlify
7. ✅ Share your live link!

---

**That's it! Your blockchain healthcare app is deployed!** 🎉
