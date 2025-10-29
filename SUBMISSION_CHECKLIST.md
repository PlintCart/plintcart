# 📋 Base Batches Submission Checklist

**Deadline: October 24, 2024** ⏰

---

## ✅ Required Before Submission

### 1. Smart Contract Deployment
- [ ] Get Base Sepolia ETH from [Coinbase Faucet](https://portal.cdp.coinbase.com/products/faucet)
- [ ] Deploy `PlintOrders.sol` to Base Sepolia (see `contracts/README.md`)
- [ ] Copy contract address to `.env` file
- [ ] Verify contract on BaseScan (optional but recommended)
- [ ] Test contract functions at `/onchain` route

### 2. Application Setup
- [ ] Set up Coinbase Developer Platform account
- [ ] Get API key from [Coinbase Portal](https://portal.cdp.coinbase.com/)
- [ ] Add `VITE_COINBASE_API_KEY` to `.env`
- [ ] Add `VITE_PLINT_ORDERS_CONTRACT_ADDRESS` to `.env`
- [ ] Test app locally: `npm run dev`
- [ ] Verify Smart Wallet connection works

### 3. Make At Least 1 Transaction on Base Testnet
- [ ] Connect Coinbase Wallet at `/onchain`
- [ ] Create a test product onchain
- [ ] Place a test order
- [ ] Save transaction hashes for submission
- [ ] Screenshot transactions on BaseScan

### 4. Deploy to Public URL
- [ ] Build production version: `npm run build`
- [ ] Deploy to Netlify/Vercel
- [ ] Test deployed app works
- [ ] Verify wallet connection on deployed version
- [ ] Test at least one transaction on live site

### 5. Create GitHub Repository
- [ ] Make repository public
- [ ] Push all code to GitHub
- [ ] Add clear README.md (use `BASE_BATCHES_README.md` as template)
- [ ] Include license (MIT recommended)
- [ ] Add `.env.example` with instructions
- [ ] Create proper .gitignore (don't commit `.env`!)

### 6. Record Demo Video (1+ minute)
**Required Sections:**
- [ ] **Intro** (10s): Your name + project name
- [ ] **Problem Statement** (15s): What problem does this solve?
- [ ] **Live Demo** (20-30s): 
  - Connect Smart Wallet
  - Create product onchain
  - Place order
  - Show transaction on BaseScan
- [ ] **Solution** (10s): How does plint solve the problem?
- [ ] **Architecture** (10s): Tech stack overview (OnchainKit, Smart Contracts, Base)

**Video Tips:**
- Record in 1080p minimum
- Clear audio (use good mic)
- Screen recording + face cam (optional but better)
- Upload to YouTube (unlisted or public)
- Enable captions

### 7. Prepare Application Form
Gather this information for the submission form:

- [ ] **Project Name:** plint
- [ ] **Team Members:** [Your name(s)]
- [ ] **Project Description:** (50-100 words)
- [ ] **Demo URL:** [Your deployed app URL]
- [ ] **GitHub Repository:** [Your repo URL]
- [ ] **Video URL:** [YouTube/Loom link]
- [ ] **Contract Address:** [Base Sepolia contract address]
- [ ] **Transaction Proof:** [At least 1 tx hash]
- [ ] **Category:** DeFi / Payments
- [ ] **What makes it unique:** Onchain escrow for any business type

---

## 📝 Sample Application Answers

### Project Description (Example)
```
plint is an onchain business ordering platform built on Base that allows 
any business to accept crypto payments with 0.5% fees (vs 2-3% traditional). 
Features Smart Wallet integration, onchain escrow, and instant settlements. 
Merchants create products onchain, customers pay with one click, and funds 
are released automatically. Built with OnchainKit, wagmi, and Solidity.
```

### What Makes It Unique? (Example)
```
Unlike existing crypto payment processors, plint offers:
1. Universal business support (any product/service)
2. Smart contract escrow (trustless)
3. 0.5% fees (10x cheaper than Stripe)
4. Smart Wallet integration (no crypto knowledge needed)
5. Onchain order history (transparent & immutable)
```

---

## 🎯 Testing Script

Before submitting, test this flow:

1. **Visit `/onchain` page**
2. **Click "Connect Wallet"**
   - Should open Coinbase Smart Wallet
   - Should connect without errors
3. **Create Product:**
   - Product ID: `TEST-001`
   - Price: `0.001` ETH
   - Metadata: `https://example.com/product.json`
   - Click "Create Product"
   - Wait for transaction confirmation
4. **Place Order:**
   - Product ID: `TEST-001`
   - Payment: `0.001` ETH
   - Delivery: `Test order for Base Batches`
   - Click "Place Order"
   - Wait for confirmation
5. **Verify on BaseScan:**
   - Click transaction link
   - Confirm shows on BaseScan
   - Screenshot for proof

---

## 📸 Screenshots to Take

For your submission and video:

1. [ ] Homepage with "plint × Base" branding
2. [ ] `/onchain` demo page
3. [ ] Connected Smart Wallet
4. [ ] "Create Product" form filled
5. [ ] Transaction pending in wallet
6. [ ] Transaction confirmed
7. [ ] BaseScan page showing transaction
8. [ ] Product created successfully
9. [ ] Order placed successfully
10. [ ] Order details on chain

---

## 🚨 Common Issues & Solutions

### Issue: "Cannot connect wallet"
**Solution:** 
- Check you're on Base Sepolia network
- Try different browser
- Clear browser cache

### Issue: "Insufficient funds"
**Solution:**
- Get more testnet ETH from Coinbase Faucet
- Wait a few minutes for faucet to process

### Issue: "Transaction failed"
**Solution:**
- Check contract address in `.env`
- Verify you have enough ETH for gas
- Check BaseScan for error message

### Issue: "Contract not deployed"
**Solution:**
- Deploy contract using `contracts/README.md` guide
- Update `.env` with correct address
- Restart dev server

---

## 📧 Submission Links

- **Builder Track Application:** [Insert Base Batches form link]
- **Discord Support:** [Base Discord]
- **Documentation:** [base.org/build](https://base.org/build)

---

## ⏰ Final Steps (Day of Deadline)

**Morning:**
- [ ] Final test of all features
- [ ] Deploy latest changes
- [ ] Verify live site works

**Afternoon:**
- [ ] Record demo video
- [ ] Upload to YouTube
- [ ] Fill out application form
- [ ] Double-check all links work

**Before 11:59 PM:**
- [ ] Submit application
- [ ] Screenshot confirmation
- [ ] Join Base Discord and introduce project
- [ ] Tweet about submission (optional)

---

## 🎉 Post-Submission

- [ ] Join Base Batches Discord channel
- [ ] Connect with other builders
- [ ] Prepare for feedback sessions
- [ ] Plan improvements based on judge feedback

---

**Good luck! You've got this! 🚀**

Questions? Check:
- `BASE_BATCHES_README.md` - Full project documentation
- `contracts/README.md` - Smart contract deployment
- Base Discord - Community support
