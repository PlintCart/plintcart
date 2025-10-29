import { useState, useEffect } from 'react';
import { SmartWallet } from '@/components/SmartWallet';
import { useOnchainOrders } from '@/hooks/useOnchainOrders';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Loader2, ShoppingCart, Store, Package } from 'lucide-react';

export default function OnchainDemo() {
  const { toast } = useToast();
  const {
    isConnected,
    address,
    createProduct,
    placeOrder,
    isPending,
    isConfirming,
    isConfirmed,
    hash,
  } = useOnchainOrders();

  // Create Product Form
  const [productId, setProductId] = useState('');
  const [price, setPrice] = useState('');
  const [metadataURI, setMetadataURI] = useState('');

  // Place Order Form
  const [orderProductId, setOrderProductId] = useState('');
  const [orderPrice, setOrderPrice] = useState('');
  const [deliveryDetails, setDeliveryDetails] = useState('');
  
  // Show success toast when transaction confirms
  useEffect(() => {
    if (isConfirmed && hash) {
      toast({
        title: '✅ Transaction Confirmed!',
        description: (
          <div className="space-y-2">
            <p>Your transaction is now onchain on Base Sepolia</p>
            <a
              href={`https://sepolia.basescan.org/tx/${hash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-500 underline block"
            >
              View on BaseScan →
            </a>
          </div>
        ),
        duration: 10000, // Show for 10 seconds
      });
    }
  }, [isConfirmed, hash, toast]);

  const handleCreateProduct = async () => {
    console.log('🔵 Create Product clicked!', { productId, price, metadataURI, isConnected, address });
    
    if (!isConnected) {
      toast({
        title: '⚠️ Wallet Not Connected',
        description: 'Please connect your wallet first',
        variant: 'destructive',
      });
      return;
    }
    
    try {
      console.log('🟢 Calling createProduct...');
      await createProduct(productId, price, metadataURI);
      console.log('✅ Create product transaction sent');
      // Success will be shown by useEffect when confirmed
    } catch (error: any) {
      console.error('❌ Create product error:', error);
      toast({
        title: '❌ Transaction Failed',
        description: error.message || error.shortMessage || 'Failed to create product',
        variant: 'destructive',
      });
    }
  };

  const handlePlaceOrder = async () => {
    console.log('🔵 Place Order clicked!', { orderProductId, orderPrice, deliveryDetails, isConnected, address });
    
    if (!isConnected) {
      toast({
        title: '⚠️ Wallet Not Connected',
        description: 'Please connect your wallet first',
        variant: 'destructive',
      });
      return;
    }
    
    try {
      console.log('🟢 Calling placeOrder...');
      await placeOrder(orderProductId, orderPrice, deliveryDetails);
      console.log('✅ Place order transaction sent');
      // Success will be shown by useEffect when confirmed
    } catch (error: any) {
      console.error('❌ Place order error:', error);
      toast({
        title: '❌ Transaction Failed',
        description: error.message || error.shortMessage || 'Failed to place order',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white dark:from-gray-900 dark:to-gray-800 p-6">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            plint × Base
          </h1>
          <p className="text-xl text-muted-foreground">
            Onchain Business Ordering Platform
          </p>
          <div className="flex justify-center">
            <SmartWallet />
          </div>
        </div>

        {/* Connection Status */}
        {!isConnected && (
          <Card className="border-yellow-500 bg-yellow-50 dark:bg-yellow-950">
            <CardContent className="pt-6">
              <p className="text-center text-yellow-800 dark:text-yellow-200">
                👆 Connect your wallet to start using onchain features
              </p>
            </CardContent>
          </Card>
        )}

        {isConnected && (
          <>
            {/* Transaction Status */}
            {(isPending || isConfirming) && (
              <Card className="border-blue-500 bg-blue-50 dark:bg-blue-950">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-center gap-3">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span className="text-blue-800 dark:text-blue-200">
                      {isPending && 'Waiting for wallet confirmation...'}
                      {isConfirming && 'Transaction processing on Base...'}
                    </span>
                  </div>
                </CardContent>
              </Card>
            )}

            {isConfirmed && hash && (
              <Card className="border-green-500 bg-green-50 dark:bg-green-950 animate-in fade-in-50 duration-500">
                <CardContent className="pt-6">
                  <div className="text-center space-y-3">
                    <div className="text-4xl">🎉</div>
                    <p className="text-green-800 dark:text-green-200 font-semibold text-lg">
                      ✅ Transaction Confirmed!
                    </p>
                    <p className="text-green-700 dark:text-green-300 text-sm">
                      Your transaction is now live on Base blockchain
                    </p>
                    <div className="flex justify-center gap-2 pt-2">
                      <a
                        href={`https://sepolia.basescan.org/tx/${hash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
                      >
                        View on BaseScan
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                        </svg>
                      </a>
                    </div>
                    <p className="text-xs text-muted-foreground font-mono break-all">
                      {hash}
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Main Features Grid */}
            <div className="grid md:grid-cols-2 gap-6">
              {/* Create Product */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Store className="h-5 w-5" />
                    List Product Onchain
                  </CardTitle>
                  <CardDescription>
                    Create a product listing that lives on Base blockchain
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="productId">Product ID</Label>
                    <Input
                      id="productId"
                      placeholder="e.g., PROD-001"
                      value={productId}
                      onChange={(e) => setProductId(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="price">Price (ETH)</Label>
                    <Input
                      id="price"
                      type="number"
                      step="0.001"
                      placeholder="0.01"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="metadata">Metadata URI (IPFS/URL)</Label>
                    <Input
                      id="metadata"
                      placeholder="ipfs://... or https://..."
                      value={metadataURI}
                      onChange={(e) => setMetadataURI(e.target.value)}
                    />
                  </div>
                  <Button
                    onClick={handleCreateProduct}
                    disabled={!productId || !price || isPending || isConfirming}
                    className="w-full"
                    title={!productId || !price ? 'Please fill in Product ID and Price' : 'Create product onchain'}
                  >
                    {isPending || isConfirming ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <Package className="mr-2 h-4 w-4" />
                        Create Product
                      </>
                    )}
                  </Button>
                  {(!productId || !price) && (
                    <p className="text-xs text-yellow-600 dark:text-yellow-400 text-center">
                      ⚠️ Fill in all required fields to enable button
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Place Order */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ShoppingCart className="h-5 w-5" />
                    Place Order Onchain
                  </CardTitle>
                  <CardDescription>
                    Purchase a product with onchain payment on Base
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="orderProductId">Product ID</Label>
                    <Input
                      id="orderProductId"
                      placeholder="e.g., PROD-001"
                      value={orderProductId}
                      onChange={(e) => setOrderProductId(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="orderPrice">Payment Amount (ETH)</Label>
                    <Input
                      id="orderPrice"
                      type="number"
                      step="0.001"
                      placeholder="0.01"
                      value={orderPrice}
                      onChange={(e) => setOrderPrice(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="delivery">Delivery Details</Label>
                    <Input
                      id="delivery"
                      placeholder="Shipping address or details"
                      value={deliveryDetails}
                      onChange={(e) => setDeliveryDetails(e.target.value)}
                    />
                  </div>
                  <Button
                    onClick={handlePlaceOrder}
                    disabled={!orderProductId || !orderPrice || isPending || isConfirming}
                    className="w-full"
                    title={!orderProductId || !orderPrice ? 'Please fill in Product ID and Payment Amount' : 'Place order onchain'}
                  >
                    {isPending || isConfirming ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <ShoppingCart className="mr-2 h-4 w-4" />
                        Place Order
                      </>
                    )}
                  </Button>
                  {(!orderProductId || !orderPrice) && (
                    <p className="text-xs text-yellow-600 dark:text-yellow-400 text-center">
                      ⚠️ Fill in all required fields to enable button
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Features Info */}
            <Card className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 border-blue-200 dark:border-blue-800">
              <CardHeader>
                <CardTitle>🎯 Base Batches Integration Features</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="flex items-start gap-2">
                    <span className="text-2xl">✅</span>
                    <div>
                      <p className="font-semibold">Smart Wallet</p>
                      <p className="text-sm text-muted-foreground">
                        Coinbase Smart Wallet with gasless transactions
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-2xl">🔗</span>
                    <div>
                      <p className="font-semibold">Basenames Ready</p>
                      <p className="text-sm text-muted-foreground">
                        Support for .base.eth naming system
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-2xl">📝</span>
                    <div>
                      <p className="font-semibold">Smart Contracts</p>
                      <p className="text-sm text-muted-foreground">
                        Deployed on Base Sepolia testnet
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-2xl">⚡</span>
                    <div>
                      <p className="font-semibold">OnchainKit</p>
                      <p className="text-sm text-muted-foreground">
                        Built with Base's official toolkit
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {/* Connected Wallet Info */}
        {isConnected && address && (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Connected Wallet</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="font-mono text-xs break-all">{address}</p>
            </CardContent>
          </Card>
        )}
        
        {/* Debug Info */}
        <Card className="bg-gray-50 dark:bg-gray-900">
          <CardHeader>
            <CardTitle className="text-sm">🔧 Debug Info</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs font-mono">
            <div>
              <span className="text-muted-foreground">Wallet Connected: </span>
              <span className={isConnected ? 'text-green-600' : 'text-red-600'}>
                {isConnected ? '✅ Yes' : '❌ No'}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">Address: </span>
              <span>{address || 'Not connected'}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Contract Address: </span>
              <span className="break-all">{import.meta.env.VITE_PLINT_ORDERS_CONTRACT_ADDRESS || '❌ NOT SET'}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Transaction Pending: </span>
              <span>{isPending ? '✅ Yes' : 'No'}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Transaction Confirming: </span>
              <span>{isConfirming ? '✅ Yes' : 'No'}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Transaction Hash: </span>
              <span className="break-all">{hash || 'None'}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
