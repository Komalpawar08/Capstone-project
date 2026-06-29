import sys
import json
from datetime import datetime

def generate_invoice(data):
    client_name = data.get("client_name", "Valued Client")
    client_email = data.get("client_email", "client@example.com")
    project_name = data.get("project_name", "General Consulting")
    invoice_number = data.get("invoice_number", f"INV-{datetime.now().strftime('%Y%m%d')}-01")
    date_issued = data.get("date_issued", datetime.now().strftime("%Y-%m-%d"))
    due_days = data.get("due_days", 15)
    
    items = data.get("items", [])
    tax_rate = data.get("tax_rate", 0.0) # e.g. 0.08 for 8%
    currency = data.get("currency", "USD")
    currency_symbol = "$" if currency == "USD" else "€" if currency == "EUR" else "£" if currency == "GBP" else f"{currency} "

    # If no items provided, add a default item
    if not items:
        items = [
            {"name": "Initial Project Consultation & Scoping", "quantity": 1, "rate": 150.0}
        ]

    subtotal = 0.0
    calculated_items = []
    
    for item in items:
        name = item.get("name", "Service Item")
        # Support either hours/rate or quantity/rate
        qty = float(item.get("hours", item.get("quantity", 1)))
        rate = float(item.get("rate", 0.0))
        total = qty * rate
        subtotal += total
        
        calculated_items.append({
            "name": name,
            "quantity": qty,
            "rate": rate,
            "total": total
        })
        
    tax_amount = subtotal * tax_rate
    grand_total = subtotal + tax_amount
    
    # Generate Text-Based Invoice
    border = "=" * 60
    thin_line = "-" * 60
    
    invoice_text = f"""
{border}
                   BIZPILOT AI - INVOICE
{border}
Invoice Number: {invoice_number}
Date Issued:    {date_issued}
Due Date:       {(datetime.strptime(date_issued, "%Y-%m-%d") if isinstance(date_issued, str) else datetime.now()).strftime("%Y-%m-%d")} (Net {due_days})
Status:         Unpaid

BILL FROM:
BizPilot AI Systems Inc.
100 Innovation Way, Suite 400
support@bizpilot.ai

BILL TO:
Client Name:  {client_name}
Client Email: {client_email}
Project:      {project_name}
{thin_line}
ITEMS & SERVICES:
"""
    
    for i, item in enumerate(calculated_items, 1):
        invoice_text += f"{i:2d}. {item['name'][:40]:<40} | {item['quantity']:>5.1f} @ {currency_symbol}{item['rate']:>7.2f} | {currency_symbol}{item['total']:>8.2f}\n"
        
    invoice_text += f"""{thin_line}
Subtotal:                                            {currency_symbol}{subtotal:>9.2f}
Tax ({tax_rate * 100:.1f}%):                                         {currency_symbol}{tax_amount:>9.2f}
{border}
GRAND TOTAL DUE:                                     {currency_symbol}{grand_total:>9.2f}
{border}
Thank you for your business!
For questions regarding this invoice, please contact billing@bizpilot.ai.
"""

    return {
        "invoice_number": invoice_number,
        "date_issued": date_issued,
        "client_name": client_name,
        "client_email": client_email,
        "project_name": project_name,
        "items": calculated_items,
        "subtotal": subtotal,
        "tax_rate": tax_rate,
        "tax_amount": tax_amount,
        "grand_total": grand_total,
        "currency": currency,
        "invoice_text": invoice_text
    }

if __name__ == "__main__":
    try:
        # Read from stdin
        input_data = sys.stdin.read()
        if not input_data.strip():
            # Use dummy data
            data = {
                "client_name": "Acme Corp",
                "client_email": "billing@acme.com",
                "project_name": "Web App Development",
                "tax_rate": 0.08,
                "items": [
                    {"name": "Frontend Development", "hours": 40, "rate": 100},
                    {"name": "Backend Setup", "hours": 30, "rate": 120}
                ]
            }
        else:
            data = json.loads(input_data)
            
        result = generate_invoice(data)
        print(json.dumps(result, indent=2))
    except Exception as e:
        print(json.dumps({"error": str(e)}), file=sys.stderr)
        sys.exit(1)
