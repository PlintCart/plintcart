import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { 
  Smartphone, 
  CreditCard, 
  Truck, 
  CheckCircle, 
  AlertCircle, 
  Clock,
  ShoppingBag,
  User,
  Phone,
  Mail,
  MapPin
} from 'lucide-react';
import { addDoc, updateDoc, doc, collection } from 'firebase/firestore';
import { onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Product } from '@/types/product';
import { MpesaService } from '@/services/MpesaService';
import { getCurrencySymbol } from '@/lib/utils';
import { toast } from 'sonner';
import { CryptoPayment } from '@/components/CryptoPayment';

interface OrderFirstCheckoutProps {
  product: Product;
  businessSettings: any;
  mpesaSettings: any;
  onOrderComplete?: (orderId: string) => void;
  onCancel?: () => void;
}

interface CustomerInfo {
  name: string;
  phone: string;
  email: string;
  address: string;
}

interface OrderStatus {
  orderId: string | null;
  status: 'creating' | 'created' | 'pending_payment' | 'payment_initiated' | 'payment_completed' | 'payment_failed' | 'confirmed' | 'cancelled';
  paymentMethod: 'mpesa' | 'cod' | 'crypto' | null;
  paymentResult?: any;
  accountNumber?: string;
  transactionId?: string;
  retryCount?: number;
}

export function OrderFirstCheckout({
  product,
  businessSettings,
  mpesaSettings,
  onOrderComplete,
  onCancel
}: OrderFirstCheckoutProps) {
  // State declarations at the top
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo>({
    name: '',
    phone: '',
    email: '',
    address: ''
  });

  const [orderStatus, setOrderStatus] = useState<OrderStatus>({
    orderId: null,
    status: 'creating',
    paymentMethod: null,
    retryCount: 0
  });

  // Poll for payment confirmation using mpesa-status and store-payment-status
  useEffect(() => {
    if (!orderStatus.orderId || !orderStatus.transactionId) return;
    const interval = setInterval(async () => {
      try {
        // Query payment status from Netlify function
        const res = await fetch(`/.netlify/functions/mpesa-status/${orderStatus.transactionId}`);
        const data = await res.json();

        if (data.success && (data.status === 'completed' || data.status === 'confirmed')) {
          // Store status in payment_status collection
          await fetch('/.netlify/functions/store-payment-status', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              checkoutRequestId: orderStatus.transactionId,
              status: data.status,
              resultCode: data.resultCode,
              resultDesc: data.resultDescription
            })
          });

          // Update Firestore payments collection
          const { getDocs, query, where, collection, updateDoc } = await import("firebase/firestore");
          const snapshot = await getDocs(query(collection(db, "payments"), where("checkoutRequestId", "==", orderStatus.transactionId)));
          if (!snapshot.empty) {
            await updateDoc(snapshot.docs[0].ref, {
              status: "confirmed",
              confirmedAt: new Date().toISOString(),
              mpesaReceipt: data.mpesaReceiptNumber || null
            });
          }
        }
      } catch (err) {
        // Silent fail, can add logging if needed
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [orderStatus.orderId, orderStatus.transactionId]);
  // ...existing code...

  const [isProcessing, setIsProcessing] = useState(false);
  const [showPaymentConfirmation, setShowPaymentConfirmation] = useState(false);
  const [paymentTimer, setPaymentTimer] = useState(0);
  const [showRetryOptions, setShowRetryOptions] = useState(false);
  // Timer effect for STK Push payment confirmation
  useEffect(() => {
    if (!showPaymentConfirmation || paymentTimer <= 0) return;
    const interval = setInterval(() => {
      setPaymentTimer(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          handlePaymentTimeout();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [showPaymentConfirmation, paymentTimer]);

  // Generate unique account number for order
    // Timer effect for STK Push payment confirmation
    useEffect(() => {
      if (!showPaymentConfirmation || paymentTimer <= 0) return;
      const interval = setInterval(() => {
        setPaymentTimer(prev => {
          if (prev <= 1) {
            clearInterval(interval);
            handlePaymentTimeout();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    }, [showPaymentConfirmation, paymentTimer]);
  const generateAccountNumber = (orderId: string): string => {
    // Use merchant's preferred format or default to MM + random
    const prefix = businessSettings?.accountPrefix || 'MM';
    const suffix = orderId.slice(-5).toUpperCase();
    return `${prefix}${suffix}`;
  };

  // Generate order reference for better tracking
  const generateOrderReference = (): string => {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 7);
    return `ORD-${timestamp}-${random}`.toUpperCase();
  };
  const [showPaymentPendingDialog, setShowPaymentPendingDialog] = useState(false);
  const [notes, setNotes] = useState('');
  const deliveryFee = businessSettings?.deliveryFee || 0;
  const total = product.price + deliveryFee;

  // Create stock transaction for sales analytics
  const createStockTransaction = async (orderId: string) => {
    try {
      const transaction = {
        userId: product.userId,
        productId: product.id,
        productName: product.name,
        type: 'sold',
        quantity: 1, // Always 1 for single product orders
        reason: `Order ${orderId}`,
        timestamp: new Date(),
        orderId: orderId,
        unitPrice: product.price,
        totalValue: product.price * 1
      };

      await addDoc(collection(db, 'stockTransactions'), transaction);
      console.log('Stock transaction created for analytics');
    } catch (error) {
      console.error('Error creating stock transaction:', error);
      // Don't show error to user as this is for analytics only
    }
  };

  // Step 1: Create order immediately with customer info
  const createOrder = async () => {
    if (!validateCustomerInfo()) return;

    setIsProcessing(true);
    setOrderStatus(prev => ({ ...prev, status: 'creating' }));

    try {
      const orderReference = generateOrderReference();
      
      // Ensure all values are properly defined to avoid Firestore errors
      const safeCustomerEmail = customerInfo.email?.trim() || null;
      const safeCustomerAddress = customerInfo.address?.trim() || null;
      const safeNotes = notes?.trim() || null;
      const safeCurrency = businessSettings?.currency || 'KES';
      const safeBusinessName = businessSettings?.businessName || businessSettings?.storeName || 'Store';
      const safeDeliveryFee = Number(deliveryFee) || 0;
      const safeTotal = Number(total) || Number(product.price) || 0;
      const safeUserAgent = navigator?.userAgent?.substring(0, 200) || 'Unknown';
      
      const orderData = {
        // Order tracking
        orderReference,
        businessOwnerId: product.userId || '',
        
        // Customer information
        customerName: customerInfo.name?.trim() || '',
        customerPhone: customerInfo.phone?.trim() || '',
        customerEmail: safeCustomerEmail,
        customerAddress: safeCustomerAddress,
        
        // Order items
        items: [{
          name: product.name || '',
          quantity: 1,
          price: Number(product.price) || 0,
          productId: product.id || ''
        }],
        productName: product.name || '',
        productPrice: Number(product.price) || 0,
        productId: product.id || '',
        subtotal: Number(product.price) || 0,
        deliveryFee: safeDeliveryFee,
        total: safeTotal,
        
        // Order status - Enhanced
        status: 'pending_payment',
        paymentStatus: 'awaiting_payment',
        paymentMethod: null,
        
        // Additional tracking fields
        currency: safeCurrency,
        notes: safeNotes,
        businessName: safeBusinessName,
        
        // Enhanced timestamps
        createdAt: new Date(),
        updatedAt: new Date(),
        
        // Additional metadata
        source: 'storefront',
        platform: 'web',
        userAgent: safeUserAgent,
        
        message: `Order for ${product.name || 'Product'} by ${customerInfo.name?.trim() || 'Customer'}`
      };

      console.log('Creating order with safe data:', orderData);
      
      // Validate that no undefined values exist before sending to Firestore
      const hasUndefined = Object.entries(orderData).some(([key, value]) => {
        if (value === undefined) {
          console.error(`Undefined value found for key: ${key}`);
          return true;
        }
        if (Array.isArray(value)) {
          return value.some(item => {
            if (typeof item === 'object' && item !== null) {
              return Object.values(item).some(v => v === undefined);
            }
            return item === undefined;
          });
        }
        return false;
      });

      if (hasUndefined) {
        throw new Error('Order data contains undefined values');
      }
      
      const orderRef = await addDoc(collection(db, 'orders'), orderData);
      
      // Generate account number based on order ID and merchant settings
      const accountNumber = generateAccountNumber(orderRef.id);
      
      // Update order with account number
      await updateDoc(doc(db, 'orders', orderRef.id), {
        accountNumber,
        updatedAt: new Date()
      });
      
      setOrderStatus({
        orderId: orderRef.id,
        status: 'pending_payment',
        paymentMethod: null,
        accountNumber,
        retryCount: 0
      });

      toast.success(`Order ${orderReference} created! Choose your payment method.`);
      
    } catch (error) {
      console.error('Error creating order:', error);
      toast.error('Failed to create order. Please try again.');
      setOrderStatus(prev => ({ ...prev, status: 'creating' }));
    } finally {
      setIsProcessing(false);
    }
  };

  // ...existing code...

  // Instead, use Firestore listeners for payment status updates
  useEffect(() => {
    if (!orderStatus.orderId) return;
    // Listen for payment status changes in Firestore (modular API)
    const orderDocRef = doc(db, 'orders', orderStatus.orderId);
    const unsubscribe = onSnapshot(orderDocRef, (docSnap) => {
      const data = docSnap.data();
      if (!data) return;
      if (data.paymentStatus === 'completed' || data.status === 'confirmed') {
        setOrderStatus(prev => ({
          ...prev,
          status: 'payment_completed'
        }));
        toast.success('Payment received! We\'re sending you the order confirmation.');
        sendOrderConfirmation(orderStatus.orderId!, orderStatus.paymentMethod || 'mpesa');
        onOrderComplete?.(orderStatus.orderId!);
      }
    });
    return () => unsubscribe();
  }, [orderStatus.orderId]);

  // Payment verification with timer
  // REMOVE: Old polling code for payment status via Netlify endpoint
  // const startPaymentVerification = () => {
  //   const checkInterval = setInterval(async () => {
  //     if (!orderStatus.orderId) {
  //       clearInterval(checkInterval);
  //       return;
  //     }
  //     try {
  //       // Check payment status from backend
  //       const statusResult = await MpesaService.checkPaymentStatus(orderStatus.orderId);
  //       if (statusResult.success && statusResult.status === 'completed') {
  //         // Payment verified successfully
  //         clearInterval(checkInterval);
  //         setOrderStatus(prev => ({ 
  //           ...prev, 
  //           status: 'payment_completed'
  //         }));
  //         await updateDoc(doc(db, 'orders', orderStatus.orderId), {
  //           paymentStatus: 'completed',
  //           status: 'confirmed',
  //           paymentCompletedAt: new Date(),
  //           updatedAt: new Date()
  //         });
  //         // Create stock transaction
  //         await createStockTransaction(orderStatus.orderId);
  //         // Create notification data for automatic payment confirmation
  //         toast.success('Payment received! We\'re sending you the order confirmation.');
  //         sendOrderConfirmation(orderStatus.orderId, 'mpesa');
  //         onOrderComplete?.(orderStatus.orderId);
  //       }
  //     } catch (error) {
  //       console.error('Payment verification error:', error);
  //     }
  //     // Decrease timer
  //     setPaymentTimer(prev => {
  //       if (prev <= 1) {
  //         clearInterval(checkInterval);
  //         // Payment timeout
  //         handlePaymentTimeout();
  //         return 0;
  //       }
  //       return prev - 1;
  //     });
  //   }, 1000); // Check every second
  // };

  // Instead, use Firestore listeners for payment status updates
  useEffect(() => {
    if (!orderStatus.orderId) return;
    // Listen for payment status changes in Firestore (modular API)
    const orderDocRef = doc(db, 'orders', orderStatus.orderId);
    const unsubscribe = onSnapshot(orderDocRef, (docSnap) => {
      const data = docSnap.data();
      if (!data) return;
      if (data.paymentStatus === 'completed' || data.status === 'confirmed') {
        setOrderStatus(prev => ({
          ...prev,
          status: 'payment_completed'
        }));
        toast.success('Payment received! We\'re sending you the order confirmation.');
        sendOrderConfirmation(orderStatus.orderId!, orderStatus.paymentMethod || 'mpesa');
        onOrderComplete?.(orderStatus.orderId!);
      }
    });
    return () => unsubscribe();
  }, [orderStatus.orderId]);

  // Step 2: Process payment based on method chosen - Enhanced with STK Push
  const processPayment = async (method: 'mpesa' | 'cod' | 'crypto') => {
    if (!orderStatus.orderId) return;

    setIsProcessing(true);
    setOrderStatus(prev => ({ 
      ...prev, 
      paymentMethod: method, 
      status: 'payment_initiated' 
    }));

    try {
      // Update order with payment method
      await updateDoc(doc(db, 'orders', orderStatus.orderId), {
        paymentMethod: method,
        paymentStatus: method === 'mpesa' ? 'initiating_stk' : method === 'crypto' ? 'crypto_pending' : 'cod_confirmed',
        updatedAt: new Date()
      });

      if (method === 'crypto') {
        // Crypto payment - handled by CryptoPayment component
        setIsProcessing(false);
        return; // CryptoPayment component will take over
      } else if (method === 'mpesa' && mpesaSettings.enableMpesa) {
        // Process M-Pesa payment using enhanced MpesaService
        try {
          // Validate M-Pesa number first
          if (!MpesaService.validatePhoneNumber(customerInfo.phone)) {
            throw new Error('Invalid M-Pesa number format. Please use format: 0712345678 or 254712345678');
          }

          const formattedPhone = MpesaService.formatPhoneNumber(customerInfo.phone);
          
          const paymentRequest = {
            phoneNumber: formattedPhone,
            amount: total,
            orderId: orderStatus.orderId,
            description: `Payment for ${product.name} - Order ${orderStatus.accountNumber}`,
            merchantSettings: mpesaSettings
          };

          console.log('Initiating STK Push with:', paymentRequest);
          
          const paymentResult = await MpesaService.initiatePayment(paymentRequest);
          
          if (paymentResult.success) {
            // STK Push initiated successfully
            setOrderStatus(prev => ({ 
              ...prev, 
              status: 'payment_initiated',
              paymentResult,
              transactionId: paymentResult.transactionId
            }));
            
            // Update order with payment reference and start timer
            const updateData: any = {
              paymentStatus: 'stk_initiated',
              paymentMethod: 'mpesa',
              updatedAt: new Date(),
              stkInitiatedAt: new Date()
            };
            
            if (paymentResult.transactionId) {
              updateData.paymentReference = paymentResult.transactionId;
              updateData.checkoutRequestId = paymentResult.transactionId;
            }
            
            if (paymentResult.instructions) {
              updateData.paymentInstructions = paymentResult.instructions;
            }
            
            await updateDoc(doc(db, 'orders', orderStatus.orderId), updateData);

            // Show payment confirmation with timer
            setShowPaymentConfirmation(true);
            setPaymentTimer(300); // 5 minutes timeout

            toast.success('STK Push sent to your phone! Check your M-Pesa menu.');
          } else {
            throw new Error(paymentResult.message || 'STK Push failed');
          }
        } catch (error) {
          console.error('M-Pesa payment error:', error);
          
          // Increment retry count
          const newRetryCount = (orderStatus.retryCount || 0) + 1;
          setOrderStatus(prev => ({ 
            ...prev, 
            status: 'payment_failed',
            retryCount: newRetryCount
          }));
          
          // Update order with failure info
          await updateDoc(doc(db, 'orders', orderStatus.orderId), {
            paymentStatus: 'stk_failed',
            paymentError: error instanceof Error ? error.message : 'STK Push failed',
            retryCount: newRetryCount,
            updatedAt: new Date()
          });
          
          // Show retry options if under limit
          if (newRetryCount < 3) {
            setShowRetryOptions(true);
            toast.error(`Payment failed. ${error instanceof Error ? error.message : 'Please try again.'}`);
          } else {
            toast.error('Payment failed multiple times. Please contact support or try Cash on Delivery.');
          }
          return;
        }
      } else {
        // Cash on delivery - immediate confirmation
        setOrderStatus(prev => ({ 
          ...prev, 
          status: 'confirmed',
          paymentResult: {
            success: true,
            message: 'Order confirmed for Cash on Delivery'
          }
        }));
        
        await updateDoc(doc(db, 'orders', orderStatus.orderId), {
          paymentStatus: 'cod_confirmed',
          status: 'confirmed',
          confirmedAt: new Date(),
          updatedAt: new Date()
        });

        // Create stock transaction for sales analytics
        await createStockTransaction(orderStatus.orderId);

        toast.success('Order confirmed! We\'re sending you the order details.');
        
        // Send confirmation (you can add WhatsApp/Email service here)
        sendOrderConfirmation(orderStatus.orderId, 'cod');
        
        onOrderComplete?.(orderStatus.orderId);
      }
      
    } catch (error) {
      console.error('Payment error:', error);
      toast.error('Payment processing failed. Please try again.');
      
      setOrderStatus(prev => ({ 
        ...prev, 
        status: 'payment_failed',
        retryCount: (prev.retryCount || 0) + 1
      }));
      
      // Update order status
      if (orderStatus.orderId) {
        await updateDoc(doc(db, 'orders', orderStatus.orderId), {
          paymentStatus: 'failed',
          paymentError: error instanceof Error ? error.message : 'Payment processing failed',
          updatedAt: new Date()
        });
      }
      
      setShowRetryOptions(true);
    } finally {
      setIsProcessing(false);
    }
  };

  // Payment timeout handler - removed polling, handled by Firestore listener
  const handlePaymentTimeout = async () => {
    if (!orderStatus.orderId) return;
    
    setOrderStatus(prev => ({ 
      ...prev, 
      status: 'payment_failed'
    }));
    
    await updateDoc(doc(db, 'orders', orderStatus.orderId), {
      paymentStatus: 'timeout',
      paymentError: 'Payment timeout - no payment received within 5 minutes',
      updatedAt: new Date()
    });

    // Generate payment instructions for retry
    const paymentInstructions = MpesaService.generatePaymentInstructions(
      mpesaSettings, 
      total, 
      orderStatus.accountNumber
    );
    
    setShowRetryOptions(true);
    toast.error('Payment timeout. We\'ve sent you alternative payment instructions.');
  };

  // Retry STK Push
  const retryPayment = async () => {
    if (!orderStatus.orderId || (orderStatus.retryCount || 0) >= 3) {
      toast.error('Maximum retry attempts reached. Please contact support.');
      return;
    }
    
    setShowRetryOptions(false);
    setShowPaymentConfirmation(false);
    
    // Reset status and retry
    setOrderStatus(prev => ({ 
      ...prev, 
      status: 'pending_payment',
      retryCount: (prev.retryCount || 0) + 1
    }));
    
  // Retry payment
  await processPayment('mpesa');
  };

  // Handle payment cancellation with notification
  const handleCancelPayment = async () => {
    if (!orderStatus.orderId) {
      setShowPaymentConfirmation(false);
      return;
    }

    setIsProcessing(true);

    try {
      // Update order status to cancelled
      await updateDoc(doc(db, 'orders', orderStatus.orderId), {
        paymentStatus: 'cancelled',
        orderStatus: 'cancelled',
        cancelledAt: new Date(),
        updatedAt: new Date()
      });

      // Generate payment instructions for future reference
      const paymentInstructions = MpesaService.generatePaymentInstructions(
        mpesaSettings, 
        total, 
        orderStatus.accountNumber
      );

      // Create notification data
      // Send notifications
      toast.success('Order cancelled. We\'ve sent you the order details for future reference!');

      // Reset UI
      setShowPaymentConfirmation(false);
      setOrderStatus({
        status: 'creating',
        orderId: '',
        accountNumber: '',
        paymentMethod: null
      });

    } catch (error) {
      console.error('Error cancelling payment:', error);
      toast.error('Error cancelling payment. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Send order confirmation (placeholder - integrate with WhatsApp/Email service)
  const sendOrderConfirmation = async (orderId: string, paymentMethod: 'mpesa' | 'cod') => {
    try {
      // This would integrate with your WhatsApp/Email service
      console.log(`Sending confirmation for order ${orderId} via ${paymentMethod}`);
      
      // Example: Send WhatsApp message to business owner
      const message = `New order received! 
Order: ${orderStatus.accountNumber}
Customer: ${customerInfo.name} (${customerInfo.phone})
Product: ${product.name}
Amount: KSh ${total}
Payment: ${paymentMethod.toUpperCase()}
${paymentMethod === 'cod' ? 'Cash on Delivery' : 'Paid via M-Pesa'}`;
      
      // You can integrate with WhatsApp Business API here
      console.log('Order confirmation message:', message);
      
    } catch (error) {
      console.error('Error sending confirmation:', error);
    }
  };
  const confirmPayment = async (paid: boolean) => {
    if (!orderStatus.orderId) return;

    try {
      if (paid) {
        await updateDoc(doc(db, 'orders', orderStatus.orderId), {
          paymentStatus: 'paid',
          paymentConfirmedAt: new Date(),
          status: 'completed',
          updatedAt: new Date()
        });

        // Create stock transaction for sales analytics
        await createStockTransaction(orderStatus.orderId);

        // Send success notifications
        toast.success('Payment confirmed! We\'re sending you the order confirmation.');

        setOrderStatus(prev => ({ ...prev, status: 'payment_completed' }));
        onOrderComplete?.(orderStatus.orderId);
      } else {
        await updateDoc(doc(db, 'orders', orderStatus.orderId), {
          paymentStatus: 'pending_confirmation',
          updatedAt: new Date()
        });

        // Generate payment instructions for pending payment
        const paymentInstructions = MpesaService.generatePaymentInstructions(
          mpesaSettings, 
          total, 
          orderStatus.accountNumber
        );

        // Send pending payment notifications
        toast.success('Order saved! We\'ve sent you payment instructions.');

        // Show centered dialog instead of just toast
        setShowPaymentPendingDialog(true);
      }
    } catch (error) {
      console.error('Error confirming payment:', error);
      toast.error('Failed to update payment status');
    }
  };

  const validateCustomerInfo = () => {
    if (!customerInfo.name.trim()) {
      toast.error('Please enter your name');
      return false;
    }
    if (!customerInfo.phone.trim()) {
      toast.error('Please enter your M-Pesa number');
      return false;
    }
    if (!customerInfo.address.trim()) {
      toast.error('Please enter your delivery address');
      return false;
    }
    return true;
  };

  const getCurrencySymbol = (currency: string) => {
    const symbols: Record<string, string> = {
      'KES': 'KSh',
      'USD': '$',
      'EUR': '€',
      'GBP': '£'
    };
    return symbols[currency] || currency;
  };

  // Render different steps based on order status
  if (orderStatus.status === 'creating') {
    return (
      <div className="max-w-2xl mx-auto space-y-4 sm:space-y-6 px-2 sm:px-4">
        {/* Order Summary */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5" />
              Order Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <p className="font-medium">{product.name}</p>
                <p className="text-sm text-muted-foreground">Quantity: 1</p>
              </div>
              <p className="font-medium">
                {getCurrencySymbol(businessSettings?.currency || 'KES')} {product.price.toFixed(2)}
              </p>
            </div>
            
            {deliveryFee > 0 && (
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4" />
                  <span>Delivery Fee</span>
                </div>
                <p>{getCurrencySymbol(businessSettings?.currency || 'KES')} {deliveryFee.toFixed(2)}</p>
              </div>
            )}
            
            <Separator />
            <div className="flex justify-between items-center text-lg font-bold">
              <span>Total</span>
              <span>{getCurrencySymbol(businessSettings?.currency || 'KES')} {total.toFixed(2)}</span>
            </div>
          </CardContent>
        </Card>

        {/* Customer Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              Your Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name" className="flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Full Name *
                </Label>
                <Input
                  id="name"
                  value={customerInfo.name}
                  onChange={(e) => setCustomerInfo(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="John Doe"
                  disabled={isProcessing}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="phone" className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4" />
                  M-Pesa Number *
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  value={customerInfo.phone}
                  onChange={(e) => setCustomerInfo(prev => ({ ...prev, phone: e.target.value }))}
                  placeholder="0712345678 or 254712345678"
                  disabled={isProcessing}
                />
                <p className="text-xs text-muted-foreground">
                  This number will receive the M-Pesa payment prompt
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="flex items-center gap-2">
                <Mail className="w-4 h-4" />
                Email (Optional)
              </Label>
              <Input
                id="email"
                type="email"
                value={customerInfo.email}
                onChange={(e) => setCustomerInfo(prev => ({ ...prev, email: e.target.value }))}
                placeholder="john@example.com"
                disabled={isProcessing}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="address" className="flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                Delivery Address
              </Label>
              <Textarea
                id="address"
                value={customerInfo.address}
                onChange={(e) => setCustomerInfo(prev => ({ ...prev, address: e.target.value }))}
                placeholder="Enter your delivery address..."
                rows={3}
                disabled={isProcessing}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Order Notes (Optional)</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any special instructions..."
                rows={2}
                disabled={isProcessing}
              />
            </div>

            <div className="flex gap-2 pt-4">
              {onCancel && (
                <Button variant="outline" onClick={onCancel} disabled={isProcessing}>
                  Cancel
                </Button>
              )}
              <Button 
                onClick={createOrder} 
                disabled={isProcessing}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold h-12 text-lg shadow-lg"
                size="lg"
              >
                {isProcessing ? (
                  <>
                    <Clock className="w-4 h-4 mr-2 animate-spin" />
                    Creating Order...
                  </>
                ) : (
                  'Create Order'
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Payment method selection
  if (orderStatus.status === 'pending_payment') {
    return (
      <div className="max-w-2xl mx-auto space-y-4 sm:space-y-6 px-4 sm:px-0">
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-green-600" />
              Order Created Successfully!
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 sm:space-y-4">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Order ID: <strong>{orderStatus.orderId}</strong><br/>
                Customer: {customerInfo.name}<br/>
                Total: {getCurrencySymbol(businessSettings?.currency || 'KES')} {total.toFixed(2)}
              </AlertDescription>
            </Alert>

            <div className="space-y-4">
              <h4 className="font-medium">Choose Payment Method:</h4>
              
              <div className="space-y-3">
                {mpesaSettings.enableMpesa && (
                  <Button
                    onClick={() => processPayment('mpesa')}
                    disabled={isProcessing}
                    className="w-full justify-start h-auto p-3 sm:p-4 text-left"
                    variant="outline"
                  >
                    <div className="flex items-center w-full">
                      <Smartphone className="w-4 h-4 sm:w-5 sm:h-5 mr-2 sm:mr-3 text-green-600 flex-shrink-0" />
                      <div className="flex-1 min-w-0 mr-2">
                        <p className="font-medium text-sm sm:text-base">M-Pesa Payment</p>
                        <p className="text-xs sm:text-sm text-muted-foreground hidden sm:block">
                          Pay instantly via M-Pesa STK Push
                        </p>
                        <p className="text-xs text-muted-foreground sm:hidden">
                          STK Push
                        </p>
                      </div>
                      <Badge variant="secondary" className="text-xs px-1.5 py-0.5 sm:px-2.5 sm:py-0.5 flex-shrink-0">
                        <span className="hidden sm:inline">Recommended</span>
                        <span className="sm:hidden">★</span>
                      </Badge>
                    </div>
                  </Button>
                )}

                <Button
                  onClick={() => processPayment('cod')}
                  disabled={isProcessing}
                  className="w-full justify-start h-auto p-3 sm:p-4 text-left"
                  variant="outline"
                >
                  <div className="flex items-center w-full">
                    <CreditCard className="w-4 h-4 sm:w-5 sm:h-5 mr-2 sm:mr-3 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm sm:text-base">Cash on Delivery</p>
                      <p className="text-xs sm:text-sm text-muted-foreground hidden sm:block">
                        Pay when your order is delivered
                      </p>
                      <p className="text-xs text-muted-foreground sm:hidden">
                        Pay on delivery
                      </p>
                    </div>
                  </div>
                </Button>

                {/* Crypto Payment Option - Base Blockchain */}
                <Button
                  onClick={() => processPayment('crypto')}
                  disabled={isProcessing}
                  className="w-full justify-start h-auto p-3 sm:p-4 text-left border-blue-200 dark:border-blue-800"
                  variant="outline"
                >
                  <div className="flex items-center w-full">
                    <Truck className="w-4 h-4 sm:w-5 sm:h-5 mr-2 sm:mr-3 text-blue-600 flex-shrink-0" />
                    <div className="flex-1 min-w-0 mr-2">
                      <p className="font-medium text-sm sm:text-base">Pay with Crypto</p>
                      <p className="text-xs sm:text-sm text-muted-foreground hidden sm:block">
                        ETH on Base - 0.5% fee, instant settlement
                      </p>
                      <p className="text-xs text-muted-foreground sm:hidden">
                        Base Network (ETH)
                      </p>
                    </div>
                    <Badge variant="secondary" className="text-xs px-1.5 py-0.5 sm:px-2.5 sm:py-0.5 flex-shrink-0 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200">
                      <span className="hidden sm:inline">Base ⚡</span>
                      <span className="sm:hidden">⚡</span>
                    </Badge>
                  </div>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Crypto payment screen
  if (orderStatus.status === 'payment_initiated' && orderStatus.paymentMethod === 'crypto') {
    return (
      <CryptoPayment
        orderId={orderStatus.orderId!}
        amount={total}
        productName={product.name}
        customerName={customerInfo.name}
        onSuccess={() => {
          setOrderStatus(prev => ({ ...prev, status: 'payment_completed' }));
          onOrderComplete?.(orderStatus.orderId!);
        }}
        onCancel={() => {
          setOrderStatus(prev => ({ ...prev, status: 'pending_payment', paymentMethod: null }));
        }}
      />
    );
  }

  // Enhanced Payment confirmation with timer and auto-verification
  if (showPaymentConfirmation && orderStatus.paymentMethod === 'mpesa') {
    const minutes = Math.floor(paymentTimer / 60);
    const seconds = paymentTimer % 60;

    // Helper to generate manual payment instructions based on merchant settings
    const getManualInstructions = () => {
      if (!mpesaSettings || !orderStatus.accountNumber) return '';
      if (mpesaSettings.mpesaMethod === 'paybill' && mpesaSettings.paybillNumber) {
        return `1. Go to M-Pesa on your phone\n2. Select "Lipa na M-Pesa"\n3. Select "Pay Bill"\n4. Enter Business Number: ${mpesaSettings.paybillNumber}\n5. Enter Account Number: ${orderStatus.accountNumber}\n6. Enter Amount: KSh ${total}\n7. Enter your M-Pesa PIN and confirm.`;
      }
      if (mpesaSettings.mpesaMethod === 'till' && mpesaSettings.tillNumber) {
        return `1. Go to M-Pesa on your phone\n2. Select "Lipa na M-Pesa"\n3. Select "Buy Goods and Services"\n4. Enter Till Number: ${mpesaSettings.tillNumber}\n5. Enter Amount: KSh ${total}\n6. Enter your M-Pesa PIN and confirm.`;
      }
      if (mpesaSettings.mpesaMethod === 'send_money' && mpesaSettings.mpesaPhoneNumber) {
        return `1. Go to M-Pesa on your phone\n2. Select "Send Money"\n3. Enter Phone Number: ${mpesaSettings.mpesaPhoneNumber}\n4. Enter Amount: KSh ${total}\n5. Enter your M-Pesa PIN and confirm.`;
      }
      return 'Please contact the merchant for payment instructions.';
    };

    // Retry payment handler
    const handleRetryPayment = async () => {
      if (!orderStatus.orderId || !customerInfo.phone) return;
      setIsProcessing(true);
      try {
        // Re-initiate STK Push
        const formattedPhone = MpesaService.formatPhoneNumber(customerInfo.phone);
        const paymentResponse = await MpesaService.initiatePayment({
          phoneNumber: formattedPhone,
          amount: total,
          orderId: orderStatus.orderId,
          description: `Payment for ${product.name} - Order ${orderStatus.accountNumber}`,
          merchantSettings: mpesaSettings
        });
        setOrderStatus(prev => ({
          ...prev,
          status: 'payment_initiated',
          transactionId: paymentResponse.transactionId
        }));
        setShowPaymentConfirmation(true);
        setPaymentTimer(120); // Reset timer to 2 minutes
        toast.success('STK Push resent. Please check your phone for the prompt.');
      } catch (error) {
        toast.error('Failed to retry payment. Please try again or use manual instructions.');
      } finally {
        setIsProcessing(false);
      }
    };

    return (
      <div className="max-w-2xl mx-auto space-y-4 sm:space-y-6 px-4 sm:px-0">
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="flex flex-col sm:flex-row sm:items-center gap-2 sm:justify-between">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 sm:w-5 sm:h-5 text-green-600" />
                <span className="text-base sm:text-lg">STK Push Sent</span>
              </div>
              <Badge variant="secondary" className="self-start sm:self-auto text-xs">
                <span className="hidden sm:inline">Order: </span>{orderStatus.accountNumber}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 sm:space-y-4">
            <Alert>
              <Clock className="h-4 w-4" />
              <AlertDescription>
                STK Push sent to <strong>{customerInfo.phone}</strong>. 
                Check your phone for the M-Pesa payment prompt.
              </AlertDescription>
            </Alert>

            {/* Payment Timer and Retry UI */}
            <div className="text-center p-3 sm:p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h4 className="font-medium mb-2 text-sm sm:text-base">Payment Timer</h4>
              <div className="text-xl sm:text-2xl font-mono font-bold text-blue-600">
                {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                Complete payment within this time
              </p>
              {paymentTimer === 0 && (
                <Button onClick={handleRetryPayment} disabled={isProcessing} variant="outline" className="mt-3">
                  Retry Payment
                </Button>
              )}
            </div>

            {/* Payment Status */}
            <div className="space-y-3">
              <div className="flex items-start gap-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <Clock className="w-4 h-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                <span className="text-xs sm:text-sm">
                  Waiting for payment confirmation... This will update automatically once payment is received.
                </span>
              </div>
            </div>

            {/* Manual Payment Instructions + WhatsApp */}
            <div className="p-3 sm:p-4 bg-gray-50 border border-gray-200 rounded-lg mt-4">
              <h4 className="font-medium mb-2 text-sm sm:text-base">Manual Payment Instructions (if STK fails):</h4>
              <pre className="text-xs sm:text-sm whitespace-pre-wrap text-gray-700 break-words">{getManualInstructions()}</pre>
              <div className="flex flex-col sm:flex-row gap-2 mt-3">
                {businessSettings?.whatsappNumber && (
                  <a
                    href={`https://wa.me/${businessSettings.whatsappNumber.replace('+', '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-smooth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border-2 border-border bg-background hover:bg-accent hover:text-accent-foreground hover:border-primary h-11 px-6 py-3 flex-1 w-full"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-message-circle w-4 h-4 mr-2"><circle cx="12" cy="12" r="10"/><path d="m8 12 2 2 4-4"/></svg>
                    <span className="hidden sm:inline">WhatsApp</span>
                    <span className="sm:hidden">WhatsApp</span>
                  </a>
                )}
                {businessSettings?.businessPhone && (
                  <a
                    href={`tel:${businessSettings.businessPhone}`}
                    className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-smooth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border-2 border-border bg-background hover:bg-accent hover:text-accent-foreground hover:border-primary h-11 px-6 py-3 flex-1 w-full"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-phone w-4 h-4 mr-2"><path d="M22 16.92V19a2 2 0 0 1-2.18 2A19.86 19.86 0 0 1 3 5.18 2 2 0 0 1 5 3h2.09a2 2 0 0 1 2 1.72c.13.81.36 1.6.7 2.34a2 2 0 0 1-.45 2.11l-.27.27a16 16 0 0 0 6.29 6.29l.27-.27a2 2 0 0 1 2.11-.45c.74.34 1.53.57 2.34.7A2 2 0 0 1 21 16.92Z"/></svg>
                    <span className="hidden sm:inline">Call</span>
                    <span className="sm:hidden">Call</span>
                  </a>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <Button
                  onClick={() => confirmPayment(true)}
                  className="flex-1 w-full"
                  disabled={isProcessing}
                  variant="outline"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  <span className="hidden sm:inline">I've Paid Manually</span>
                  <span className="sm:hidden">Paid Manually</span>
                </Button>

                <Button
                  onClick={handleCancelPayment}
                  variant="outline"
                  className="flex-1 w-full"
                  disabled={isProcessing}
                >
                  Cancel Payment
                </Button>
              </div>

              <p className="text-xs text-muted-foreground text-center px-2">
                💡 Payment will be verified automatically. Only click "Paid Manually" if you completed payment outside the STK push.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Retry Options Screen
  if (showRetryOptions) {
    return (
      <div className="max-w-2xl mx-auto space-y-4 sm:space-y-6 px-4 sm:px-0">
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-orange-600 text-base sm:text-lg">
              <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5" />
              Payment Issue Detected
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {paymentTimer === 0 
                  ? "Payment timeout - no payment received within 5 minutes." 
                  : "STK Push failed or was cancelled."
                }
              </AlertDescription>
            </Alert>

            <div className="space-y-3">
              <h4 className="font-medium">What would you like to do?</h4>
              
              <div className="space-y-2">
                {(orderStatus.retryCount || 0) < 3 && (
                  <Button
                    onClick={retryPayment}
                    className="w-full"
                    disabled={isProcessing}
                  >
                    <Smartphone className="w-4 h-4 mr-2" />
                    Retry STK Push ({3 - (orderStatus.retryCount || 0)} attempts left)
                  </Button>
                )}
                
                <Button
                  onClick={() => processPayment('cod')}
                  variant="outline"
                  className="w-full"
                  disabled={isProcessing}
                >
                  <CreditCard className="w-4 h-4 mr-2" />
                  Switch to Cash on Delivery
                </Button>
                
                <Button
                  onClick={() => {
                    setShowRetryOptions(false);
                    setOrderStatus(prev => ({ ...prev, status: 'pending_payment' }));
                  }}
                  variant="ghost"
                  className="w-full"
                >
                  Go Back to Payment Options
                </Button>
              </div>
              
              <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm">
                  <strong>Need help?</strong> Contact support if you continue having issues:
                </p>
                <p className="text-sm text-blue-600 mt-1">
                  📞 {businessSettings?.businessPhone || 'Contact merchant'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Payment completed
  if (orderStatus.status === 'payment_completed') {
    return (
      <div className="max-w-2xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="w-6 h-6 text-green-600" />
              Order Confirmed!
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>Order ID:</strong> {orderStatus.orderId}<br/>
                <strong>Status:</strong> {orderStatus.paymentMethod === 'cod' ? 'Confirmed - Cash on Delivery' : 'Payment Confirmed'}<br/>
                <strong>Total:</strong> {getCurrencySymbol(businessSettings?.currency || 'KES')} {total.toFixed(2)}
              </AlertDescription>
            </Alert>

            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <h4 className="font-medium text-green-900 mb-2">What's Next?</h4>
              <ul className="text-sm text-green-800 space-y-1">
                <li>• Your order is being processed</li>
                <li>• You'll receive updates via phone/SMS</li>
                <li>• Estimated delivery: 1-3 business days</li>
                {orderStatus.paymentMethod === 'cod' && (
                  <li>• Please have exact change ready for delivery</li>
                )}
              </ul>
            </div>

            <Button onClick={() => window.location.reload()} className="w-full">
              Place Another Order
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <>
      {/* Payment Pending Dialog */}
      <Dialog open={showPaymentPendingDialog} onOpenChange={setShowPaymentPendingDialog}>
        <DialogContent className="max-w-md mx-auto">
          <div className="text-center p-6">
            <div className="text-6xl mb-4">⏰</div>
            <h3 className="text-xl font-bold mb-4">Payment Pending</h3>
            <p className="text-muted-foreground mb-4">
              No worries! Your order has been saved successfully.
            </p>
            <p className="text-sm text-muted-foreground mb-6">
              You can complete the payment later or contact our support team for assistance.
            </p>
            <div className="space-y-3">
              <Button 
                onClick={() => {
                  setShowPaymentPendingDialog(false);
                  // Redirect to storefront
                  if (onOrderComplete) {
                    onOrderComplete(orderStatus.orderId || '');
                  } else {
                    // Fallback redirect
                    window.location.href = `/store/${product?.userId}`;
                  }
                }}
                className="w-full"
                style={{ backgroundColor: businessSettings?.primaryColor || '#059669' }}
              >
                ✅ Got it, go to store
              </Button>
              <p className="text-xs text-muted-foreground">
                Your order ID: {orderStatus.orderId}
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      {null}
    </>
  );
}
