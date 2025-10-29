// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title PlintOrders
 * @dev Onchain order management system for the plint platform
 * Allows businesses to create products and customers to place orders on Base
 */
contract PlintOrders {
    
    struct Product {
        string productId;
        address merchant;
        uint256 price;
        bool isActive;
        string metadataURI; // IPFS or external link to product details
    }
    
    struct Order {
        uint256 orderId;
        string productId;
        address customer;
        address merchant;
        uint256 amount;
        uint256 timestamp;
        OrderStatus status;
        string deliveryDetails; // Encrypted or hashed delivery info
    }
    
    enum OrderStatus {
        Pending,
        Confirmed,
        Completed,
        Cancelled,
        Refunded
    }
    
    // State variables
    uint256 public orderCounter;
    mapping(string => Product) public products;
    mapping(uint256 => Order) public orders;
    mapping(address => uint256[]) public merchantOrders;
    mapping(address => uint256[]) public customerOrders;
    
    // Events
    event ProductCreated(string indexed productId, address indexed merchant, uint256 price);
    event ProductUpdated(string indexed productId, uint256 newPrice);
    event OrderCreated(uint256 indexed orderId, string productId, address indexed customer, address indexed merchant, uint256 amount);
    event OrderStatusUpdated(uint256 indexed orderId, OrderStatus newStatus);
    event OrderRefunded(uint256 indexed orderId, uint256 amount);
    
    // Platform fee (0.5% = 50 basis points)
    uint256 public constant PLATFORM_FEE_BPS = 50;
    uint256 public constant BPS_DENOMINATOR = 10000;
    address public platformWallet;
    
    constructor(address _platformWallet) {
        platformWallet = _platformWallet;
    }
    
    /**
     * @dev Create a new product listing
     */
    function createProduct(
        string memory _productId,
        uint256 _price,
        string memory _metadataURI
    ) external {
        require(bytes(_productId).length > 0, "Invalid product ID");
        require(_price > 0, "Price must be greater than 0");
        require(products[_productId].merchant == address(0), "Product already exists");
        
        products[_productId] = Product({
            productId: _productId,
            merchant: msg.sender,
            price: _price,
            isActive: true,
            metadataURI: _metadataURI
        });
        
        emit ProductCreated(_productId, msg.sender, _price);
    }
    
    /**
     * @dev Update product price and status
     */
    function updateProduct(
        string memory _productId,
        uint256 _newPrice,
        bool _isActive
    ) external {
        Product storage product = products[_productId];
        require(product.merchant == msg.sender, "Not the product owner");
        
        product.price = _newPrice;
        product.isActive = _isActive;
        
        emit ProductUpdated(_productId, _newPrice);
    }
    
    /**
     * @dev Place an order and pay for a product
     */
    function placeOrder(
        string memory _productId,
        string memory _deliveryDetails
    ) external payable {
        Product memory product = products[_productId];
        require(product.isActive, "Product not available");
        require(msg.value >= product.price, "Insufficient payment");
        
        uint256 orderId = orderCounter++;
        
        orders[orderId] = Order({
            orderId: orderId,
            productId: _productId,
            customer: msg.sender,
            merchant: product.merchant,
            amount: msg.value,
            timestamp: block.timestamp,
            status: OrderStatus.Pending,
            deliveryDetails: _deliveryDetails
        });
        
        merchantOrders[product.merchant].push(orderId);
        customerOrders[msg.sender].push(orderId);
        
        emit OrderCreated(orderId, _productId, msg.sender, product.merchant, msg.value);
    }
    
    /**
     * @dev Confirm order (merchant only)
     */
    function confirmOrder(uint256 _orderId) external {
        Order storage order = orders[_orderId];
        require(order.merchant == msg.sender, "Not the merchant");
        require(order.status == OrderStatus.Pending, "Invalid order status");
        
        order.status = OrderStatus.Confirmed;
        emit OrderStatusUpdated(_orderId, OrderStatus.Confirmed);
    }
    
    /**
     * @dev Complete order and release payment (merchant only)
     */
    function completeOrder(uint256 _orderId) external {
        Order storage order = orders[_orderId];
        require(order.merchant == msg.sender, "Not the merchant");
        require(order.status == OrderStatus.Confirmed, "Order not confirmed");
        
        order.status = OrderStatus.Completed;
        
        // Calculate platform fee
        uint256 platformFee = (order.amount * PLATFORM_FEE_BPS) / BPS_DENOMINATOR;
        uint256 merchantAmount = order.amount - platformFee;
        
        // Transfer funds
        (bool platformSuccess, ) = platformWallet.call{value: platformFee}("");
        require(platformSuccess, "Platform fee transfer failed");
        
        (bool merchantSuccess, ) = order.merchant.call{value: merchantAmount}("");
        require(merchantSuccess, "Merchant payment failed");
        
        emit OrderStatusUpdated(_orderId, OrderStatus.Completed);
    }
    
    /**
     * @dev Cancel and refund order
     */
    function refundOrder(uint256 _orderId) external {
        Order storage order = orders[_orderId];
        require(
            order.merchant == msg.sender || order.customer == msg.sender,
            "Not authorized"
        );
        require(
            order.status == OrderStatus.Pending || order.status == OrderStatus.Confirmed,
            "Cannot refund this order"
        );
        
        order.status = OrderStatus.Refunded;
        
        // Refund customer
        (bool success, ) = order.customer.call{value: order.amount}("");
        require(success, "Refund failed");
        
        emit OrderRefunded(_orderId, order.amount);
        emit OrderStatusUpdated(_orderId, OrderStatus.Refunded);
    }
    
    /**
     * @dev Get all orders for a merchant
     */
    function getMerchantOrders(address _merchant) external view returns (uint256[] memory) {
        return merchantOrders[_merchant];
    }
    
    /**
     * @dev Get all orders for a customer
     */
    function getCustomerOrders(address _customer) external view returns (uint256[] memory) {
        return customerOrders[_customer];
    }
    
    /**
     * @dev Get product details
     */
    function getProduct(string memory _productId) external view returns (Product memory) {
        return products[_productId];
    }
    
    /**
     * @dev Get order details
     */
    function getOrder(uint256 _orderId) external view returns (Order memory) {
        return orders[_orderId];
    }
}
