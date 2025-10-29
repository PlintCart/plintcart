import { useCallback } from 'react';
import { useAccount, useWriteContract, useReadContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseEther, formatEther } from 'viem';

// Contract ABI (Application Binary Interface)
const PLINT_ORDERS_ABI = [
  {
    type: 'function',
    name: 'createProduct',
    inputs: [
      { name: '_productId', type: 'string' },
      { name: '_price', type: 'uint256' },
      { name: '_metadataURI', type: 'string' }
    ],
    outputs: [],
    stateMutability: 'nonpayable'
  },
  {
    type: 'function',
    name: 'placeOrder',
    inputs: [
      { name: '_productId', type: 'string' },
      { name: '_deliveryDetails', type: 'string' }
    ],
    outputs: [],
    stateMutability: 'payable'
  },
  {
    type: 'function',
    name: 'confirmOrder',
    inputs: [{ name: '_orderId', type: 'uint256' }],
    outputs: [],
    stateMutability: 'nonpayable'
  },
  {
    type: 'function',
    name: 'completeOrder',
    inputs: [{ name: '_orderId', type: 'uint256' }],
    outputs: [],
    stateMutability: 'nonpayable'
  },
  {
    type: 'function',
    name: 'refundOrder',
    inputs: [{ name: '_orderId', type: 'uint256' }],
    outputs: [],
    stateMutability: 'nonpayable'
  },
  {
    type: 'function',
    name: 'getProduct',
    inputs: [{ name: '_productId', type: 'string' }],
    outputs: [
      {
        type: 'tuple',
        components: [
          { name: 'productId', type: 'string' },
          { name: 'merchant', type: 'address' },
          { name: 'price', type: 'uint256' },
          { name: 'isActive', type: 'bool' },
          { name: 'metadataURI', type: 'string' }
        ]
      }
    ],
    stateMutability: 'view'
  },
  {
    type: 'function',
    name: 'getOrder',
    inputs: [{ name: '_orderId', type: 'uint256' }],
    outputs: [
      {
        type: 'tuple',
        components: [
          { name: 'orderId', type: 'uint256' },
          { name: 'productId', type: 'string' },
          { name: 'customer', type: 'address' },
          { name: 'merchant', type: 'address' },
          { name: 'amount', type: 'uint256' },
          { name: 'timestamp', type: 'uint256' },
          { name: 'status', type: 'uint8' },
          { name: 'deliveryDetails', type: 'string' }
        ]
      }
    ],
    stateMutability: 'view'
  },
  {
    type: 'function',
    name: 'getMerchantOrders',
    inputs: [{ name: '_merchant', type: 'address' }],
    outputs: [{ type: 'uint256[]' }],
    stateMutability: 'view'
  },
  {
    type: 'function',
    name: 'getCustomerOrders',
    inputs: [{ name: '_customer', type: 'address' }],
    outputs: [{ type: 'uint256[]' }],
    stateMutability: 'view'
  },
  {
    type: 'event',
    name: 'ProductCreated',
    inputs: [
      { name: 'productId', type: 'string', indexed: true },
      { name: 'merchant', type: 'address', indexed: true },
      { name: 'price', type: 'uint256' }
    ]
  },
  {
    type: 'event',
    name: 'OrderCreated',
    inputs: [
      { name: 'orderId', type: 'uint256', indexed: true },
      { name: 'productId', type: 'string' },
      { name: 'customer', type: 'address', indexed: true },
      { name: 'merchant', type: 'address', indexed: true },
      { name: 'amount', type: 'uint256' }
    ]
  }
] as const;

// Contract address (will be set after deployment to Base testnet)
const CONTRACT_ADDRESS = import.meta.env.VITE_PLINT_ORDERS_CONTRACT_ADDRESS as `0x${string}` || '0x';

export function useOnchainOrders() {
  const { address, isConnected } = useAccount();
  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({ hash });

  // Create product onchain
  const createProduct = useCallback(
    async (productId: string, priceInEth: string, metadataURI: string) => {
      if (!isConnected) throw new Error('Wallet not connected');
      
      return writeContract({
        address: CONTRACT_ADDRESS,
        abi: PLINT_ORDERS_ABI,
        functionName: 'createProduct',
        args: [productId, parseEther(priceInEth), metadataURI],
      });
    },
    [isConnected, writeContract]
  );

  // Place order onchain
  const placeOrder = useCallback(
    async (productId: string, priceInEth: string, deliveryDetails: string) => {
      if (!isConnected) throw new Error('Wallet not connected');
      
      return writeContract({
        address: CONTRACT_ADDRESS,
        abi: PLINT_ORDERS_ABI,
        functionName: 'placeOrder',
        args: [productId, deliveryDetails],
        value: parseEther(priceInEth),
      });
    },
    [isConnected, writeContract]
  );

  // Confirm order (merchant only)
  const confirmOrder = useCallback(
    async (orderId: number) => {
      if (!isConnected) throw new Error('Wallet not connected');
      
      return writeContract({
        address: CONTRACT_ADDRESS,
        abi: PLINT_ORDERS_ABI,
        functionName: 'confirmOrder',
        args: [BigInt(orderId)],
      });
    },
    [isConnected, writeContract]
  );

  // Complete order (merchant only)
  const completeOrder = useCallback(
    async (orderId: number) => {
      if (!isConnected) throw new Error('Wallet not connected');
      
      return writeContract({
        address: CONTRACT_ADDRESS,
        abi: PLINT_ORDERS_ABI,
        functionName: 'completeOrder',
        args: [BigInt(orderId)],
      });
    },
    [isConnected, writeContract]
  );

  // Refund order
  const refundOrder = useCallback(
    async (orderId: number) => {
      if (!isConnected) throw new Error('Wallet not connected');
      
      return writeContract({
        address: CONTRACT_ADDRESS,
        abi: PLINT_ORDERS_ABI,
        functionName: 'refundOrder',
        args: [BigInt(orderId)],
      });
    },
    [isConnected, writeContract]
  );

  return {
    address,
    isConnected,
    createProduct,
    placeOrder,
    confirmOrder,
    completeOrder,
    refundOrder,
    isPending,
    isConfirming,
    isConfirmed,
    error,
    hash,
    CONTRACT_ADDRESS,
  };
}

// Hook to read product data
export function useProduct(productId: string) {
  const { data, isLoading, error } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: PLINT_ORDERS_ABI,
    functionName: 'getProduct',
    args: [productId],
  });

  return {
    product: data,
    isLoading,
    error,
  };
}

// Hook to read order data
export function useOrder(orderId: number) {
  const { data, isLoading, error } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: PLINT_ORDERS_ABI,
    functionName: 'getOrder',
    args: [BigInt(orderId)],
  });

  return {
    order: data,
    isLoading,
    error,
  };
}

// Hook to get merchant orders
export function useMerchantOrders(merchantAddress?: `0x${string}`) {
  const { data, isLoading, error } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: PLINT_ORDERS_ABI,
    functionName: 'getMerchantOrders',
    args: merchantAddress ? [merchantAddress] : undefined,
  });

  return {
    orderIds: data,
    isLoading,
    error,
  };
}

export { PLINT_ORDERS_ABI, CONTRACT_ADDRESS };
