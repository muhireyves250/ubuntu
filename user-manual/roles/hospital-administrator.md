# Hospital Administrator

As a Hospital Administrator you oversee your facility. You watch how it is doing, set how many emergency cases it can take, look after staff accounts, and read the facility reports. You can look at mothers' records but you do not treat or change them. This chapter covers each of those in turn. For sign-in, notifications and settings see [Getting started](../getting-started.md).

Your sidebar has: **Dashboard**, **Patient Registry**, **Risk Classification**, **Pharmacy Inventory**, **Referral Log**, **Reports** and **Staff Management**.

## Your dashboard

![The hospital administrator dashboard](../.gitbook/assets/hospital-admin-dashboard.png)

1. Open **Dashboard**. **Overview** is at the top. Use the drop-down at its right to choose **Last 7 days**, **Last 30 days**, **Last 90 days** or **All time**.
2. The coloured bar under it shows your facility's emergency capacity: how many active emergency cases you have out of your limit, and **Available**, **Nearly Full** or **Full**. See [Set the emergency capacity](#set-the-emergency-capacity).
3. Three boxes count your facility's referrals: **Pending referrals**, **Accepted referrals** and **Closed referrals**.
4. Four counts follow: **Patients registered**, **ANC visits logged**, **Active red cases** and **Pending follow-ups**.
5. **Risk Distribution** shows how many mothers are in each colour. Use its drop-down to switch between **All cases** and **Active pregnancies**.
6. **Active Referrals** lists referrals in progress. Select **View all** to open the **Referral Log**.
7. On the right, **Following Module** lists mothers who need attention at your facility.

The colours are the system's assessment, which a clinician confirms or changes. See [What is UbuntuMed](../what-is-ubuntumed.md#the-four-risk-colours).

### What you are told about

Your notifications are for oversight. You see **Hospital at Full Emergency Capacity** when your facility cannot accept new emergency referrals until a case closes. You also see **RED-Risk Case at Your Facility** and **Referral Activity at Your Facility** when a referral was sent from or received at your facility today. See [Notifications](../getting-started.md#notifications).

## Set the emergency capacity

Your facility has a limit on how many active emergency cases it can take at once. When the limit is reached the facility shows **Full** and stops receiving new emergency referrals.

1. On the **Dashboard**, select **Edit limit** in the capacity bar, type the number and select **Save**. Select **Cancel** to leave it as it was.
2. Or open **Settings**, choose the **Facility** tab, and under **Emergency Capacity** type the limit and select **Save**. The page shows "Capacity limit saved." and how many cases are active now.

## Look at mothers and referrals

You can open **Patient Registry**, **Risk Classification** and **Referral Log** to follow your facility's mothers and referrals. These pages work as they do for nurses, see [Find a mother](nurse.md#find-a-mother) and [Referrals](nurse.md#referrals). Records are for reading only. You cannot accept referrals, give treatment or edit clinical records.

**Pharmacy Inventory** shows the facility's stock. You can also add items and restock it. See [Pharmacy inventory](pharmacist.md#pharmacy-inventory).

## Staff Management

![Staff Management, with the Register New Staff form and the staff list](../.gitbook/assets/admin-staff-management.png)

Open **Staff Management**. It has the **Register New Staff** form on top and a list of your facility's staff below.

### Register a staff member

1. Fill in **Username**, **Full Name** and **Title** (for example "In charge of ANC").
2. Under **Role**, choose **Nurse (ANC)**, **Laboratory Nurse**, **Gynecologist** or **Pharmacist**.
3. Type an **Initial Password**. All five fields are required, and the password needs at least 6 characters.
4. Select **Register Staff**.
5. The page says "Account created for" the name, and that they can now log in with the username. Give the person their username and initial password, and advise them to change the password in **Settings** (see [Getting started](../getting-started.md#settings)).

You cannot register another Hospital Administrator or a Community Health Worker here. Those accounts are created centrally. If you need one, ask your UbuntuMed contact.

### Suspend, activate or reset a password

The list shows each person's **Staff** (name and username), **Role**, **Status** (**Active** or **Suspended**) and **Actions**.

1. To block someone from signing in, select **Suspend** on their row. The status becomes **Suspended** and the button changes to **Activate**. Select **Activate** to let them in again.
2. To give someone a new password, for example after they forgot it, select **Reset Password**, type the new one in **New password**, and select **Save**. The row says "Password reset." Select **Cancel** to leave without changing it.

If no one is registered the list says "No staff registered at your facility yet."

## Reports

Open **Reports**. At the top right, choose the period: **Last 7 days**, **Last 30 days** (shown first), **Last 90 days** or **All time**. Choose a report with the tabs **Maternal Care**, **Referral**, **Laboratory** or **Staff Performance**. All of them are counts for your facility only.

### Maternal Care

![The Maternal Care report](../.gitbook/assets/admin-report-maternal-care.png)

1. Four counts: **ANC visits logged**, **High-risk pregnancies**, **Emergency pregnancies** and **Deliveries recorded**.
2. **Delivery Outcome**: **Live birth**, **Stillbirth** and **Maternal death**.
3. **Delivery Method**: **Vaginal**, **Cesarean** and **Assisted**.
4. **Neonatal Outcome**: **Alive** and **Deceased**.

### Referral

![The Referral report](../.gitbook/assets/admin-report-referral.png)

**Incoming referrals**, **Outgoing referrals**, **Accepted referrals**, **Emergency referrals** and **Avg. time to accept**. The average shows a dash when there is nothing to average yet.

### Laboratory

![The Laboratory report](../.gitbook/assets/admin-report-laboratory.png)

**Laboratory requests**, **Completed tests**, **Pending requests**, **Critical results** and **Avg. request-to-acceptance**, which is how long requests wait before a laboratory nurse takes them.

### Staff Performance

![The Staff Performance report](../.gitbook/assets/admin-report-staff-performance.png)

Four lists of names and counts. **ANC Nurse Workload (visits logged)**, **Laboratory Nurse Workload (requests fulfilled)**, **Emergency Cases Accepted (by nurse)** and **Specialist Recommendations Authored**. A list with nothing in the period says so, for example "No visits in this window." Use these numbers to see how work is shared. They count work, not how well it was done.
