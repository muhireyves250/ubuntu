# Pharmacist

As a Pharmacist you give mothers the drugs a nurse has prescribed and keep your facility's stock up to date. This chapter follows that work from your dashboard to the history of what you have handed out. For sign-in, notifications and settings see [Getting started](../getting-started.md). To see where your work fits in a mother's care, see the [Patient journey](../patient-journey.md).

Your sidebar has: **Dashboard**, **Pharmacy Inventory**, **Drug Requests** and **Dispensing History**.

## Your dashboard

![The pharmacist dashboard](../.gitbook/assets/pharmacist-dashboard.png)

1. Open **Dashboard**. The heading shows your name and your facility ("Pharmacy Dashboard").
2. Four counts sit under it: **Pending** (waiting for you), **In Progress** (someone has taken them), **Dispensed** and **Low / Out of Stock**.
3. **Waiting for Drugs** lists the oldest open requests first. Select one to open it, or select **View all** to open **Drug Requests**. When nothing is waiting it says "No open drug requests — prescriptions from nurses will appear here."
4. Under **Quick Actions**, select **View Drug Requests** or **Manage Inventory**.

When a nurse prescribes drugs for a mother, a **New Drug Request** notification tells you who prescribed how many drugs and for whom. See [Notifications](../getting-started.md#notifications).

## The request queue

![The Drug Requests queue](../.gitbook/assets/pharmacist-requests.png)

**Drug Requests** is headed "Find the patient at the counter by ID or phone, then dispense their drugs". It lists open requests only, with the one that has waited longest at the top. Requests that are already dispensed are in [Dispensing History](#dispensing-history).

1. When the mother reaches the counter, type her national ID or phone number in **Search by ID or Phone**. If nothing matches you see "No open drug request matches this ID or phone."
2. Each row shows **Patient**, **Phone**, **Drugs** (how many), **Prescribed By**, **Status** (**Pending** or **In Progress**) and **Requested Time**.
3. Select **View** to open the request.

The screenshot above is from a facility with no open requests. When there are some, each one is a row in this table.

## Open a request and take it

A request opens with the mother's details at the top (**Patient Name**, **Patient ID**, **Phone** and **Age / Gestational**) and **Prescribed Drugs** below. Each drug shows its dosage and quantity, the nurse's instructions for the mother if any, and the stock you hold: for example "12 tablets in stock", "Out of stock" or "Not in inventory catalog". A **Partner** tag marks a drug prescribed for her partner.

![An open request](../.gitbook/assets/pharmacist-request-detail.png)

1. A new request says **Request is Pending**. Do not go further until the mother is at the counter.
2. Select **Accept Request & Prepare Drugs**. This locks the request to you, so a colleague does not prepare the same drugs. Its status changes to **In Progress**.
3. Select **← Back** to leave without doing more. Your request stays **In Progress**.

## Dispense the drugs

Once you have accepted a request, the page shows **Dispense Drugs**.

1. For each drug, check **Prescribed** against the stock note.
2. In **Give**, type how many you hand over. It starts at the prescribed quantity, or at what is in stock if that is less, and it cannot be more than what is in stock. Give less when stock is short.
3. If any drug is given short, write why in **Note for the nurse**. The page reminds you with "some drugs given short — say why".
4. Select **Confirm & Dispense**. The request moves to **Dispensing History** and the stock goes down by what you gave. Check your numbers first: you cannot dispense the same request twice.

## Dispensing History

![Dispensing History](../.gitbook/assets/pharmacist-history.png)

**Dispensing History** is headed "Drugs already handed to patients at your facility." and shows how many have been dispensed. The newest is first.

1. Type in **Search by ID or Phone** to find a mother.
2. Each row shows her name, ID and phone, the drugs given and when.
3. Select a row to open it. It shows **Gave** a number **of** the prescribed quantity for each drug, then who dispensed it, when, and your note if you wrote one.

## Pharmacy inventory

**Pharmacy Inventory** lists the facility's drugs and consumables: **Item**, **Category**, **Unit**, **Quantity**, **Reorder Level**, **Unit Price** and **Status** (**In Stock**, **Low Stock** or **Out of Stock**). Nurses and administrators can look at the list too, but it says "Stock is managed by the pharmacist.", and only you and the Hospital Administrator see the controls to change it.

To add a new item:

1. Fill in the form at the top: **Item name**, **Category** (**Drug** or **Consumable**), **Unit** (for example capsule), **Quantity on hand**, **Reorder level** and **Unit price (Fr)**.
2. Select **Add Item**.

To change the stock of an item already listed:

1. Type a number in the **Qty** box on its row.
2. Select **+ Restock** to add that many, or **− Remove** to take that many away.

The status shows **Low Stock** once the quantity is at or below the reorder level. The **Low / Out of Stock** count on your dashboard shows how many items need attention. Dispensing lowers stock for you, so you only need to adjust it when stock arrives or is lost.
