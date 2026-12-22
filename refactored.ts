// ============================================================================
//  Refactored code
// ============================================================================

type Item = {
  sku: string;
  name: string;
  price: number;
  qty: number;
  category: string; // "electronics" | "books" | "other"
};

export class Customer {
  public name: string;
  public type: string; // "regular" | "gold" | "platinum" | "employee"
  public email: string;
  public street: string;
  public city: string;
  public country: string;
  public zip: string;
  public joinedYear: number;
  public orders: any[] = [];
  public points: number = 0;

  constructor(
    name: string,
    type: string,
    email: string,
    street: string,
    city: string,
    country: string,
    zip: string,
    joinedYear: number
  ) {
    this.name = name;
    this.type = type;
    this.email = email;
    this.street = street;
    this.city = city;
    this.country = country;
    this.zip = zip;
    this.joinedYear = joinedYear;
  }
}

export class OrderProcessor {
  public log: string[] = [];

    validateOrderInputData(customer: Customer | null, items: Item[]) : asserts customer is Customer {
    if (customer == null) {
        this.log.push("No customer");
        throw new CustomerNotFoundException();
    }
    if (!items.length) {
        this.log.push("No items");
        throw new ItemNotFoundException();
    }
  }

  calculateShipping(customer: Customer, express: boolean){
    let shipping = 0;
    if (customer.country == "EG") {
        express ? shipping = 80 : shipping = 40;
        
        if (customer.city == "Cairo" || customer.city == "Giza") shipping = shipping - 10;
    } else if (customer.country == "SA" || customer.country == "AE") {
        express ? shipping = 250 : shipping = 150;
    } else {
        express ? shipping = 400 : shipping = 300;
    }
    return shipping;
  }

  calculateWeight(items: Item[]){
    let weight = 0;
    for (const item of items) {
        if (item.category == "electronics") weight += 2 * item.qty;
        else if (item.category == "books") weight += 0.5 * item.qty;
        else weight += 1 * item.qty;
    }
    return weight;
  }

  process(
    customer: Customer | null,
    items: Item[],
    couponCode: string,
    express: boolean,
    giftWrap: boolean,
    isTest: boolean
  ): number {

    this.validateOrderInputData(customer, items);

    let total = 0;
    for (const item of items) {
        total = total + item.price * item.qty;
    }

    var discount = (new Discount).calculate(customer, total, couponCode);

    total = total - discount;

    var shipping = this.calculateShipping(customer, express);

    var weight = this.calculateWeight(items);

    if (weight > 10) shipping = shipping + (weight - 10) * 5;

    if (total > 1000 && customer.type != "regular") shipping = 0;

    if (giftWrap) {
        total = total + 25;
    }
    total = total + shipping;

    // tax
    let tax = 0;
    if (customer.country == "EG") tax = total * 0.14;
    else if (customer.country == "SA") tax = total * 0.15;
    else if (customer.country == "AE") tax = total * 0.05;
    total = total + tax;

    total = Math.round(total * 100) / 100;

    if (!isTest) {
        customer.orders.push({ items: items, total: total, date: new Date() });
        customer.points = customer.points + Math.floor(total / 10);
        if (customer.type == "employee") customer.points = 0; // employees don't earn points

        var emailBody = "Hi " + customer.name + ", your total is " + total + " EGP. Shipping to " +
            customer.street + ", " + customer.city + ", " + customer.zip + ", " + customer.country;
        
        (new SendEmail(customer.email, "Order confirmed", emailBody)).send();

        this.log.push("Order processed for " + customer.email + " total=" + total);
    }

    return total;
  }

  printInvoice(customer: Customer, items: Item[], total: number): string {
    let out = "INVOICE\n";
    out += customer.name + "\n";
    out += customer.street + ", " + customer.city + ", " + customer.zip + ", " + customer.country + "\n";
    out += "----------------\n";
    let subTotal = 0;
    for (const item of items) {
      out += item.name + " x" + item.qty + " = " + item.price * item.qty + "\n";
      subTotal = subTotal + item.price * item.qty;
    }
    out += "Subtotal: " + subTotal + "\n";
    let tax = 0;
    if (customer.country == "EG") tax = 14;
    else if (customer.country == "SA") tax = 15;
    else if (customer.country == "AE") tax = 5;
    out += "VAT: " + tax + "%\n";
    out += "TOTAL: " + total + " EGP\n";
    return out;
  }
}

export class Discount{

    public log: string[] = [];

    calculate(customer: Customer, total: number, couponCode: string){
        let discount = 0;
        if (customer.type == "regular") {
            if (total > 500) discount = total * 0.02;
        } else if (customer.type == "gold") {
            discount = total * 0.05;
            if (new Date().getFullYear() - customer.joinedYear > 5) discount = discount + total * 0.02;
        } else if (customer.type == "platinum") {
            discount = total * 0.1;
            if (new Date().getFullYear() - customer.joinedYear > 5) discount = discount + total * 0.02;
        } else if (customer.type == "employee") {
            discount = total * 0.3;
        }
        discount = discount + this.calculateCouponDiscount(couponCode, customer.orders.length, total);
        return discount;
    }
    private calculateCouponDiscount(couponCode: string|null, ordersCount: number, total: number){
        if (!couponCode) return 0;
        if (couponCode == "WELCOME10" && ordersCount == 0) {
            return total * 0.1;
        }
        if (couponCode == "BLACKFRIDAY" && new Date().getMonth() == 10) {
            return 50;
        } 
        // this.log.push("Invalid coupon " + couponCode);
        return 0;
    }
}


export class SendEmail{
    private to: string;
    private subject: string;
    private body: string;

    constructor(to: string, subject: string, body: string){
        this.to = to;
        this.subject = subject;
        this.body = body;
    }
    send(){
        console.log("EMAIL to=" + this.to + " subject=" + this.subject + " body=" + this.body);
    }
}
export class CustomerNotFoundException {}
export class ItemNotFoundException {}