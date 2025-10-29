# 🚀 Quick Start - Base Integration (5 Minutes)

Get plint running with Base in under 5 minutes!

---

## Step 1: Install Dependencies (1 min)

```bash
npm install --legacy-peer-deps
```

---

## Step 2: Set Up Environment (1 min)

1. Copy the example environment file:
```bash
cp .env.example .env
```

2. Get your Coinbase API Key:
   - Visit [portal.cdp.coinbase.com](https://portal.cdp.coinbase.com/)
   - Sign in with your Coinbase account
   - Create a new API key
   - Copy the key

3. Edit `.env` and add:
```env
VITE_COINBASE_API_KEY=your_api_key_here
VITE_PLINT_ORDERS_CONTRACT_ADDRESS=0x
```

*(Contract address will be added after deployment)*

---

## Step 3: Run Development Server (30 seconds)

```bash
npm run dev
```

Visit: `http://localhost:8080/onchain`

---

## Step 4: Get Testnet ETH (1 min)

1. Install [Coinbase Wallet](https://www.coinbase.com/wallet) browser extension
2. Create or import a wallet
3. Switch to **Base Sepolia** network:
   - Network Name: `Base Sepolia`
   - RPC URL: `https://sepolia.base.org`
   - Chain ID: `84532`
   - Currency: `ETH`
   - Block Explorer: `https://sepolia.basescan.org`
4. Get free testnet ETH:
   - Visit [portal.cdp.coinbase.com/products/faucet](https://portal.cdp.coinbase.com/products/faucet)
   - Enter your wallet address
   - Claim testnet ETH

---

## Step 5: Deploy Smart Contract (2 min)

### Option A: Remix IDE (Easiest)

1. Open [remix.ethereum.org](https://remix.ethereum.org)
2. Create new file: `PlintOrders.sol`
3. Copy code from `contracts/PlintOrders.sol`
4. Click **"Compile"** (Solidity 0.8.20+)
5. Switch to **"Deploy & Run"** tab
6. Select **"Injected Provider"** (connects your wallet)
7. Make sure Base Sepolia is selected in your wallet
8. Enter your wallet address as constructor parameter
9. Click **"Deploy"**
10. Confirm transaction in wallet

**After deployment:**
- Copy the contract address
- Add to `.env`:
```env
VITE_PLINT_ORDERS_CONTRACT_ADDRESS=0xYourAddressHere
```
- Restart dev server: `Ctrl+C` then `npm run dev`

---

## Step 6: Test the Integration (1 min)

1. Visit `http://localhost:8080/onchain`
2. Click **"Connect Wallet"**
3. Approve connection in Coinbase Wallet
4. Try creating a product:
   - Product ID: `TEST-001`
   - Price: `0.001` ETH
   - Metadata: `https://example.com`
5. Click **"Create Product"** and confirm transaction
6. Wait for confirmation (10-30 seconds)
7. Check transaction on BaseScan!

---

## ✅ You're Done!

Your app is now:
- ✅ Connected to Base Sepolia
- ✅ Using Coinbase Smart Wallet
- ✅ Running onchain transactions
- ✅ Ready for Base Batches submission!

---

## Next Steps

1. **Test order flow:**
   - Create a product
   - Place an order
   - Check transactions on BaseScan

2. **Deploy to production:**
   ```bash
   npm run build
   netlify deploy --prod
   ```

3. **Record demo video:**
   - Show wallet connection
   - Create product onchain
   - Place an order
   - View on BaseScan

4. **Submit to Base Batches:**
   - Fill out the application form
   - Include your deployed URL
   - Add video link
   - Provide contract address
   - Submit transaction proof

---

## Troubleshooting

**"Wallet not connecting"**
- Refresh page
- Check you're on Base Sepolia network
- Try different browser

**"Transaction failed"**
- Check you have enough testnet ETH
- Verify contract address in `.env`
- Check error on BaseScan

**"Contract not found"**
- Make sure you deployed to Base Sepolia (not Ethereum mainnet)
- Double-check contract address
- Wait a few seconds for indexing

---

## Useful Resources

- 📖 [Full Documentation](./BASE_BATCHES_README.md)
- 📋 [Submission Checklist](./SUBMISSION_CHECKLIST.md)
- 🔧 [Contract Deployment Guide](./contracts/README.md)
- 💬 [Base Discord](https://discord.gg/base)
- 📺 [OnchainKit Docs](https://onchainkit.xyz)

---

**Need help?** Check `SUBMISSION_CHECKLIST.md` for detailed troubleshooting!

🎉 **Good luck with Base Batches!** 🚀
