# plint × Base - Onchain Business Ordering Platform

## 🎯 Base Batches Builder Track Submission

**Project Name:** plint  
**Track:** Builder Track  
**Demo URL:** [Your deployed URL here]  
**Video Demo:** [YouTube/Loom link here]  
**Contract Address (Base Sepolia):** [Your contract address here]  

---

## 📝 Problem Statement

Small businesses struggle to accept cryptocurrency payments and manage orders onchain. Traditional payment processors charge high fees (2-3%), have slow settlement times (2-7 days), and exclude billions of people without access to banking.

## 💡 Solution

**plint** is a universal business ordering platform that brings **any business onchain** with:
- ⚡ **Instant onchain payments** on Base (no settlement delays)
- 🔐 **Smart Wallet integration** (gasless, easy onboarding)
- 📝 **Smart contract escrow** (trustless order management)
- 💰 **0.5% platform fee** (vs 2-3% traditional processors)
- 🌍 **Global accessibility** (anyone with a wallet can transact)

---

## 🏗️ Architecture Overview

### Technology Stack

**Frontend:**
- React + TypeScript + Vite
- TailwindCSS + shadcn/ui
- OnchainKit (Base's official toolkit)

**Blockchain:**
- Base Sepolia (testnet)
- wagmi + viem (Ethereum interactions)
- Coinbase Smart Wallet
- Basenames support

**Smart Contracts:**
- Solidity ^0.8.20
- PlintOrders.sol (order management + payments)

**Backend:**
- Firebase (traditional data)
- IPFS (decentralized metadata - optional)

### Smart Contract Architecture

```
PlintOrders.sol
├── Product Management
│   ├── createProduct() - List products onchain
│   └── updateProduct() - Update price/status
│
├── Order Processing
│   ├── placeOrder() - Create order + send payment
│   ├── confirmOrder() - Merchant confirms
│   ├── completeOrder() - Release funds to merchant
│   └── refundOrder() - Cancel and refund
│
└── Payment Distribution
    ├── 0.5% platform fee
    └── 99.5% to merchant
```

---

## ✨ Key Features

### 1. **Smart Wallet Integration** 
- Coinbase Smart Wallet with **gasless transactions**
- One-click wallet creation
- No private key management for users

### 2. **Basenames Support**
- Ready for `.base.eth` naming system
- Display names instead of addresses
- Enhanced UX

### 3. **Onchain Order Management**
- Create products with onchain pricing
- Place orders with instant payment
- Merchant confirmation workflow
- Automatic escrow and release

### 4. **Transparent Pricing**
- All prices stored onchain
- Immutable order records
- Blockchain-verified transactions

### 5. **Mini App Ready**
- Lightweight, fast-loading interface
- Mobile-optimized design
- Can be embedded as iframe/widget

---

## 🚀 How to Run the Project

### Prerequisites
1. Node.js 18+ installed
2. Coinbase Wallet with Base Sepolia ETH
3. Git

### Installation

```bash
# Clone the repository
git clone [your-repo-url]
cd css-whisperer-pro

# Install dependencies
npm install --legacy-peer-deps

# Set up environment variables
cp .env.example .env
# Edit .env and add your:
# - VITE_COINBASE_API_KEY (from portal.cdp.coinbase.com)
# - VITE_PLINT_ORDERS_CONTRACT_ADDRESS (after deployment)

# Run the development server
npm run dev
```

The app will be available at `http://localhost:8080`

### Deploy Smart Contract

See `contracts/README.md` for detailed deployment instructions.

**Quick steps:**
1. Get Base Sepolia ETH from [Coinbase Faucet](https://portal.cdp.coinbase.com/products/faucet)
2. Open [Remix IDE](https://remix.ethereum.org)
3. Deploy `contracts/PlintOrders.sol` to Base Sepolia
4. Copy contract address to `.env`

---

## 🎥 Demo Video Script

**[1-minute minimum]**

### Intro (10 seconds)
"Hi, I'm [Your Name], and I built **plint** - an onchain business ordering platform on Base."

### Problem (15 seconds)
"Small businesses lose 2-3% on every payment to traditional processors, wait days for settlement, and can't serve the 1.7 billion people without bank accounts. That's broken."

### Demo (20 seconds)
*Show screen:*
1. Connect Coinbase Smart Wallet (one click)
2. Create a product onchain (show transaction)
3. Place an order with instant payment
4. View transaction on BaseScan

### Solution (10 seconds)
"plint brings any business onchain with Smart Wallet, instant settlements, and 0.5% fees. No banks required."

### Architecture (5 seconds)
"Built with OnchainKit, wagmi, and a custom Solidity escrow contract on Base."

---

## 📊 Evaluation Criteria Checklist

- ✅ **Onchain:** Built on Base Sepolia testnet
- ✅ **Technicality:** Smart contracts + OnchainKit integration
- ✅ **Originality:** First universal business ordering platform on Base
- ✅ **Viability:** Solves real problem (high fees, slow settlements)
- ✅ **Specific:** Tests escrow payments + onchain product listings
- ✅ **Practicality:** Anyone can use with Coinbase Wallet
- ✅ **Wow Factor:** 0.5% fees vs 2-3% traditional (10x cheaper!)

---

## 🔗 Important Links

- **Live Demo:** [Your Netlify/Vercel URL]
- **GitHub Repo:** [Your GitHub URL]
- **Demo Video:** [YouTube/Loom URL]
- **Contract on BaseScan:** `https://sepolia.basescan.org/address/[YOUR_ADDRESS]`
- **OnchainKit Demo:** `/onchain` route in the app

---

## 📝 Deployment Proof

### Transactions on Base Sepolia

1. **Contract Deployment:** 
   - TX: `[Your deployment tx hash]`
   - Contract: `[Your contract address]`

2. **Test Product Creation:**
   - TX: `[Test tx hash]`
   - Product ID: DEMO-001

3. **Test Order Placement:**
   - TX: `[Test tx hash]`
   - Order ID: 0

All transactions viewable on: https://sepolia.basescan.org

---

## 🎯 Target Customer Profile

### Primary Users
- **Small Business Owners** (restaurants, retail, services)
- **Freelancers & Creators** (selling digital/physical goods)
- **Emerging Market Merchants** (limited banking access)

### Why They Care
1. **Lower Fees:** 0.5% vs 2-3% = More profit
2. **Instant Settlement:** No 2-7 day delays = Better cash flow
3. **Global Access:** Serve crypto users globally = More customers
4. **Transparency:** Blockchain proof = Trust

---

## 🚀 Future Roadmap

### Phase 1 (Current - Base Batches)
- [x] Smart Wallet integration
- [x] Onchain product listings
- [x] Order escrow contract
- [x] Base Sepolia deployment

### Phase 2 (Post-Batches)
- [ ] Basename integration
- [ ] IPFS product metadata
- [ ] Multi-product shopping cart
- [ ] Merchant analytics dashboard
- [ ] Mobile app (React Native)

### Phase 3 (Scale)
- [ ] Base mainnet deployment
- [ ] Cross-chain support
- [ ] Merchant SDK
- [ ] Plugin for Shopify/WooCommerce

---

## 📄 License

MIT License - Open Source

---

## 🙏 Acknowledgments

Built with:
- [OnchainKit](https://onchainkit.xyz) by Coinbase
- [Base](https://base.org) blockchain
- [wagmi](https://wagmi.sh) & [viem](https://viem.sh)
- [shadcn/ui](https://ui.shadcn.com)

---

## 📞 Contact

- GitHub: [Your GitHub]
- Twitter/X: [Your Twitter]
- Email: [Your Email]

**Built for Base Batches Builder Track 2024**
