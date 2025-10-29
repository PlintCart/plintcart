import { http, createConfig } from 'wagmi';
import { base, baseSepolia } from 'wagmi/chains';
import { coinbaseWallet, metaMask, injected } from 'wagmi/connectors';

export const config = createConfig({
  chains: [base, baseSepolia],
  connectors: [
    injected(), // Support MetaMask and other injected wallets
    coinbaseWallet({
      appName: 'plint - Universal Business Ordering Platform',
      preference: 'all', // Support both Smart Wallet and extension
    }),
    metaMask(), // Explicit MetaMask support
  ],
  ssr: false,
  transports: {
    [base.id]: http(),
    [baseSepolia.id]: http(),
  },
});

// OnchainKit configuration
export const onchainKitConfig = {
  apiKey: import.meta.env.VITE_COINBASE_API_KEY || '',
  chain: baseSepolia, // Use testnet for development
  config: {
    appearance: {
      mode: 'auto' as const,
      theme: 'default' as const,
    },
  },
};
