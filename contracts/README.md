# PlintOrders Smart Contract Deployment Guide

This guide will help you deploy the PlintOrders contract to Base Sepolia testnet.

## Prerequisites

1. **Node.js and npm** installed
2. **Coinbase Wallet** with some Base Sepolia ETH
3. **Foundry** (for Solidity contract deployment) OR **Remix IDE** (easier for beginners)

## Option 1: Deploy with Remix IDE (Recommended for Quick Start)

### Step 1: Get Base Sepolia ETH
1. Go to [Coinbase Faucet](https://portal.cdp.coinbase.com/products/faucet)
2. Enter your wallet address
3. Request testnet ETH for Base Sepolia

### Step 2: Open Remix IDE
1. Visit [remix.ethereum.org](https://remix.ethereum.org)
2. Create a new file: `PlintOrders.sol`
3. Copy the contract code from `PlintOrders.sol` in this directory

### Step 3: Compile the Contract
1. Go to the "Solidity Compiler" tab
2. Select compiler version: `0.8.20` or higher
3. Click "Compile PlintOrders.sol"

### Step 4: Deploy to Base Sepolia
1. Go to the "Deploy & Run Transactions" tab
2. Change "Environment" to **"Injected Provider - MetaMask"** (or Coinbase Wallet)
3. Make sure your wallet is connected to **Base Sepolia** network:
   - Network Name: Base Sepolia
   - RPC URL: `https://sepolia.base.org`
   - Chain ID: `84532`
   - Currency Symbol: ETH
   - Block Explorer: `https://sepolia.basescan.org`
4. In the Deploy section, enter the **constructor parameter**:
   - `_platformWallet`: Your wallet address (this receives 0.5% platform fee)
5. Click **"Deploy"**
6. Confirm the transaction in your wallet

### Step 5: Copy Contract Address
1. After deployment, copy the contract address from Remix
2. Add it to your `.env` file:
   ```
   VITE_PLINT_ORDERS_CONTRACT_ADDRESS=0xYourContractAddressHere
   ```

### Step 6: Verify on BaseScan (Optional but Recommended)
1. Go to [sepolia.basescan.org](https://sepolia.basescan.org)
2. Search for your contract address
3. Click "Verify and Publish"
4. Follow the verification steps

## Option 2: Deploy with Foundry

### Install Foundry
```bash
curl -L https://foundry.paradigm.xyz | bash
foundryup
```

### Create Foundry Project
```bash
forge init plint-contracts
cd plint-contracts
```

### Add Contract
Copy `PlintOrders.sol` to `src/PlintOrders.sol`

### Deploy
```bash
# Set your private key (NEVER commit this!)
export PRIVATE_KEY=your_private_key_here

# Deploy to Base Sepolia
forge create --rpc-url https://sepolia.base.org \
  --private-key $PRIVATE_KEY \
  --constructor-args "YOUR_WALLET_ADDRESS" \
  src/PlintOrders.sol:PlintOrders \
  --etherscan-api-key YOUR_BASESCAN_API_KEY \
  --verify
```

## Testing Your Deployment

After deployment, test your contract at `/onchain` in your plint app:

1. Connect your Coinbase Wallet
2. Try creating a product
3. Try placing an order
4. View transactions on BaseScan

## Contract Functions

### Merchant Functions
- `createProduct(productId, price, metadataURI)` - List a product onchain
- `updateProduct(productId, newPrice, isActive)` - Update product
- `confirmOrder(orderId)` - Confirm a pending order
- `completeOrder(orderId)` - Complete order and release payment
- `refundOrder(orderId)` - Refund an order

### Customer Functions
- `placeOrder(productId, deliveryDetails)` - Place an order (payable)
- `refundOrder(orderId)` - Request refund

### View Functions
- `getProduct(productId)` - Get product details
- `getOrder(orderId)` - Get order details
- `getMerchantOrders(address)` - Get all merchant orders
- `getCustomerOrders(address)` - Get all customer orders

## Next Steps

1. ✅ Deploy contract to Base Sepolia
2. ✅ Update `.env` with contract address
3. ✅ Test at `/onchain` route
4. 📹 Record demo video
5. 📝 Submit to Base Batches!

## Troubleshooting

### "Insufficient funds"
- Get more testnet ETH from the Coinbase Faucet

### "Invalid address"
- Make sure you're using a valid Ethereum address for the constructor

### Contract not working
- Verify the contract address in your `.env` file
- Check you're on Base Sepolia network
- Look for transaction errors on BaseScan

## Resources

- [Base Documentation](https://docs.base.org)
- [Base Faucet](https://portal.cdp.coinbase.com/products/faucet)
- [Base Sepolia Explorer](https://sepolia.basescan.org)
- [Remix IDE](https://remix.ethereum.org)
- [OnchainKit Docs](https://onchainkit.xyz)
