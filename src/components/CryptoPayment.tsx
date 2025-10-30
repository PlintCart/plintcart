import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Loader2, Wallet, CheckCircle, AlertCircle, ExternalLink } from 'lucide-react';
import { useOnchainOrders } from '@/hooks/useOnchainOrders';
import { formatEther } from 'viem';
import { useSwitchChain, useChainId } from 'wagmi';
import { baseSepolia } from 'wagmi/chains';
import { toast } from 'sonner';
import { SmartWallet } from '@/components/SmartWallet';

interface CryptoPaymentProps {
  orderId: string;
  amount: number; // Amount in KES or local currency
  productName: string;
  customerName: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export function CryptoPayment({
  orderId,
  amount,
  productName,
  customerName,
  onSuccess,
  onCancel
}: CryptoPaymentProps) {
  const {
    address,
    isConnected,
    createProduct,
    placeOrder,
    isPending,
    isConfirming,
    isConfirmed,
    error,
    hash,
  } = useOnchainOrders();

  const chainId = useChainId();
  const { switchChain } = useSwitchChain();
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'connecting' | 'processing' | 'success' | 'failed'>('idle');
  
  // Check if on correct network
  const isCorrectNetwork = chainId === baseSepolia.id; // Base Sepolia = 84532

  // Convert amount to ETH (rough conversion for demo - 1 ETH = ~$3000 = ~390,000 KES)
  // For demo purposes, we'll use a simplified conversion
  const amountInEth = (amount / 390000).toFixed(6);

  // Monitor transaction confirmation
  useEffect(() => {
    if (isConfirmed && hash) {
      setPaymentStatus('success');
      // Wait a bit to show success message, then callback
      setTimeout(() => {
        onSuccess();
      }, 3000);
    }
  }, [isConfirmed, hash, onSuccess]);

  // Monitor errors
  useEffect(() => {
    if (error) {
      setPaymentStatus('failed');
    }
  }, [error]);

  const handlePayment = async () => {
    if (!isConnected) {
      setPaymentStatus('connecting');
      toast.error('👆 Click the "Connect Wallet" button above to get started!', {
        duration: 5000,
      });
      return;
    }

    // Check network before payment
    if (!isCorrectNetwork) {
      toast.error('Please switch to Base Sepolia network');
      try {
        await switchChain({ chainId: baseSepolia.id });
        toast.success('Switched to Base Sepolia!');
      } catch (err) {
        console.error('Network switch error:', err);
        toast.error('Please manually switch to Base Sepolia in MetaMask');
        return;
      }
    }

    setPaymentStatus('processing');
    
    try {
      console.log('🔵 Step 1: Creating product on-chain...');
      toast.info('Step 1/2: Creating product on blockchain...', { duration: 10000 });
      
      // First, create the product on-chain if it doesn't exist
      // Using orderId + timestamp to ensure uniqueness (avoid "product already exists" error)
      const uniqueProductId = `${orderId}-${Date.now()}`;
      console.log('Creating product with unique ID:', uniqueProductId);
      
      const createTxHash = await createProduct(
        uniqueProductId, // productId with timestamp
        amountInEth, // price
        `${productName} - ${customerName}` // metadata
      );
      
      console.log('⏳ Product creation transaction sent:', createTxHash);
      toast.loading('⏳ Waiting for product creation to confirm (10-15 sec)...', { 
        id: 'product-creation',
        duration: 20000 
      });
      
      // Wait for blockchain confirmation - Base Sepolia typically takes 5-10 seconds
      // We'll wait 15 seconds to be safe
      await new Promise(resolve => setTimeout(resolve, 15000));
      
      toast.dismiss('product-creation');
      console.log('✅ Product should be confirmed on blockchain now');
      toast.success('✅ Product created! Now placing order...', { duration: 3000 });
      
      // Small delay before second transaction
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      console.log('🔵 Step 2: Placing order...');
      toast.info('Step 2/2: Placing order...', { duration: 10000 });
      
      // Now place the order (use the same unique productId)
      await placeOrder(
        uniqueProductId, // Use same unique productId we created
        amountInEth,
        `Order for ${productName} by ${customerName}`
      );
      
      console.log('✅ Order placement transaction sent!');
      toast.success('Order transaction sent! Waiting for confirmation...');
    } catch (err: any) {
      console.error('❌ Payment error:', err);
      setPaymentStatus('failed');
      toast.error(err.message || 'Transaction failed');
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="w-5 h-5" />
            Pay with Crypto (Base Network)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Order Summary */}
          <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Order ID:</span>
              <span className="font-mono font-medium">{orderId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Product:</span>
              <span className="font-medium">{productName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Customer:</span>
              <span className="font-medium">{customerName}</span>
            </div>
            <div className="flex justify-between text-lg">
              <span className="font-semibold">Amount (ETH):</span>
              <span className="font-bold">{amountInEth} ETH</span>
            </div>
            <div className="text-xs text-muted-foreground text-right">
              ≈ KES {amount.toLocaleString()}
            </div>
          </div>

          {/* Wallet Connection Status */}
          {!isConnected ? (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <div className="flex items-center justify-between">
                  <div>
                    Please connect your wallet to continue with crypto payment.
                    <br />
                    <span className="text-xs text-muted-foreground mt-1 block">
                      Supported: MetaMask, Coinbase Wallet, WalletConnect
                    </span>
                  </div>
                  <div className="ml-4">
                    <SmartWallet />
                  </div>
                </div>
              </AlertDescription>
            </Alert>
          ) : (
            <Alert className="bg-green-50 dark:bg-green-950 border-green-200">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800 dark:text-green-200">
                Wallet connected: {address?.slice(0, 6)}...{address?.slice(-4)}
              </AlertDescription>
            </Alert>
          )}

          {/* Network Warning */}
          {isConnected && !isCorrectNetwork && (
            <Alert variant="destructive" className="animate-in fade-in-50">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                ⚠️ <strong>Wrong Network!</strong> You're on{' '}
                {chainId === 1 ? 'Ethereum Mainnet' : `Chain ${chainId}`}.
                <br />
                <span className="text-xs mt-1 block">
                  Click the payment button and we'll automatically switch you to Base Sepolia,
                  or manually switch in MetaMask.
                </span>
              </AlertDescription>
            </Alert>
          )}

          {/* Correct Network Confirmation */}
          {isConnected && isCorrectNetwork && (
            <Alert className="bg-blue-50 dark:bg-blue-950 border-blue-200">
              <CheckCircle className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-800 dark:text-blue-200">
                ✅ Connected to Base Sepolia Testnet
              </AlertDescription>
            </Alert>
          )}

          {/* Transaction Status */}
          {isPending && (
            <Alert className="bg-blue-50 dark:bg-blue-950 border-blue-200">
              <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
              <AlertDescription className="text-blue-800 dark:text-blue-200">
                Waiting for wallet confirmation...
                <br />
                <span className="text-xs">Please check your wallet and approve the transaction</span>
              </AlertDescription>
            </Alert>
          )}

          {isConfirming && (
            <Alert className="bg-blue-50 dark:bg-blue-950 border-blue-200">
              <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
              <AlertDescription className="text-blue-800 dark:text-blue-200">
                Transaction processing on Base Sepolia...
                <br />
                <span className="text-xs">This usually takes 5-10 seconds</span>
              </AlertDescription>
            </Alert>
          )}

          {isConfirmed && hash && (
            <Alert className="bg-green-50 dark:bg-green-950 border-green-200 animate-in fade-in-50">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800 dark:text-green-200 space-y-2">
                <div className="font-semibold">✅ Payment Confirmed!</div>
                <div className="text-xs">Your transaction is now onchain on Base</div>
                <a
                  href={`https://sepolia.basescan.org/tx/${hash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs underline hover:text-green-900 dark:hover:text-green-100"
                >
                  View on BaseScan <ExternalLink className="w-3 h-3" />
                </a>
              </AlertDescription>
            </Alert>
          )}

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Payment failed: {error.message || 'Transaction rejected'}
                <br />
                <span className="text-xs">Please try again or choose another payment method</span>
              </AlertDescription>
            </Alert>
          )}

          {/* Two-Step Process Info */}
          <Alert className="bg-yellow-50 dark:bg-yellow-950 border-yellow-200">
            <AlertCircle className="h-4 w-4 text-yellow-600" />
            <AlertDescription className="text-yellow-800 dark:text-yellow-200 text-xs">
              <strong>Note:</strong> This payment requires 2 MetaMask confirmations:
              <br />
              <span className="block mt-1">1️⃣ Create product on blockchain</span>
              <span className="block">2️⃣ Place order and send payment</span>
            </AlertDescription>
          </Alert>

          {/* Payment Information */}
          <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg space-y-2 text-sm">
            <div className="font-semibold text-blue-900 dark:text-blue-100 flex items-center gap-2">
              <CheckCircle className="w-4 h-4" />
              Why Pay with Crypto?
            </div>
            <ul className="space-y-1 text-blue-800 dark:text-blue-200 text-xs">
              <li>✅ <strong>0.5% platform fee</strong> (vs 2-3% traditional)</li>
              <li>✅ <strong>Instant settlement</strong> - No waiting days</li>
              <li>✅ <strong>Trustless escrow</strong> - Smart contract protected</li>
              <li>✅ <strong>Transparent</strong> - View on blockchain explorer</li>
              <li>✅ <strong>Global access</strong> - Anyone with a wallet</li>
            </ul>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={onCancel}
              disabled={isPending || isConfirming}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handlePayment}
              disabled={isPending || isConfirming || isConfirmed}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold"
              size="lg"
            >
              {!isConnected ? (
                'Connect Wallet First'
              ) : isPending || isConfirming ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : isConfirmed ? (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Payment Confirmed
                </>
              ) : (
                <>
                  <Wallet className="w-4 h-4 mr-2" />
                  Pay {amountInEth} ETH
                </>
              )}
            </Button>
          </div>

          {/* Network Badge */}
          <div className="flex justify-center">
            <Badge variant="outline" className="text-xs">
              💎 Powered by Base Blockchain
            </Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
