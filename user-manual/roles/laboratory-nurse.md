# Laboratory Nurse

As a Laboratory Nurse you receive the tests that ANC nurses order for mothers at your facility, enter the results, and send them back. Critical results are flagged for the nurse. This chapter follows a request from the queue to the results being sent. For sign-in, notifications and settings see [Getting started](../getting-started.md). The wider journey is in the [Patient journey](../patient-journey.md).

Your sidebar has three pages: **Dashboard**, **Lab Requests** and **Lab History**. You work only with requests for your own facility.

## Your dashboard

![The laboratory dashboard](../.gitbook/assets/lab-dashboard.png)

1. Open **Dashboard**. The welcome card shows your name, your facility and today's date.
2. Four counters show the state of the queue: **Pending**, **In Progress**, **Completed** and **Emergencies / Critical**. The last one shows two numbers, emergencies first and then critical.
3. **Recent Requests** shows the latest five. Select one to open it, or select **View all** to open the full queue.
4. **Quick Actions** has **View Laboratory Requests** and **Patient Laboratory History**.

You may also see the red **Pending Emergency Referrals** panel at the top of your pages. Accepting emergencies is work for nurses and gynecologists, so leave those to them (see the [Nurse (ANC)](nurse.md) chapter).

## The queue

![The laboratory requests queue](../.gitbook/assets/lab-requests.png)

1. Open **Lab Requests**. The page is headed **Laboratory requests**: "Most urgent first, then whoever has waited longest."
2. Use the three tabs to see each stage. Each shows how many requests it holds:
   - **Waiting to start**: no one has taken the request yet.
   - **In progress**: someone is entering results.
   - **Results sent**: finished.
3. Each card shows the mother, the tests asked for, who requested them and when, and how long it has waited. A **Normal**, **Urgent** or **Emergency** tag shows the priority. Urgent and emergency requests are shown first.
4. To find a request, type in **Search name, ID, phone or request number**. If nothing matches you see "No requests match your search."
5. Select a card to open it.

## Open a request and start it

![An open request, waiting to be started](../.gitbook/assets/lab-request-detail.png)

1. At the top you see who the request is for, her age and weeks of pregnancy, the priority and status, who requested the tests and when, and how long it has waited.
2. On the right, **Why these tests** shows the visit, the facility, and the signs and vitals recorded at the visit (and any allergies). **Blood group** shows her blood group or "Not known". **Previous results** lists her earlier results, or says "No earlier results for this patient."
3. In the main panel, **Ready to start?** lists the tests requested.
4. Select **Take request & start tests**. This assigns the request to you, so no one else works on the same samples. Do not select it until you are ready to start the tests.

Select **← Back to requests** to return to the queue.

## Enter the results

![Entering results for a request in progress](../.gitbook/assets/lab-enter-results.png)

Once you have taken a request, the main panel is headed **Enter the results**, with a count such as "0 of 1 entered". Tests are grouped by type.

1. For each test, enter the result.
   - Many tests give a list of answers. Choose one from the list, or choose **Other…** to type a result that is not listed.
   - Some tests, such as urine analysis, have one list for each reading.
   - For measured values, type the number in the result box and check the **Unit**.
2. Choose how to mark each test: **Normal**, **Abnormal** or **Critical**. When you enter a value outside the usual range the page suggests **Abnormal**. You can change it. Choose **Critical** for a result that is dangerously out of range. A critical mark is kept even if you change the value.
3. Write anything the requesting nurse should know in **Note to the requesting nurse**, for example sample quality, a delay, a test that could not be done, or follow-up needed. This is how you comment on the request.
4. Select **Review results**. Every test needs a result before you can continue.

### Check, then send

1. Under **Check before sending**, read each test with its result, unit and mark.
2. If something is wrong, select **Back to edit**.
3. Select **Send results to the nurse**.
4. The page then shows a confirmation.
   - If nothing was marked critical it says **Results Submitted**: the results are recorded and the attending ANC nurse can see them. Select **Done**.
   - If any test was marked **Critical** it says **Critical Limits Reached** and "Emergency alert has been dispatched to the attending ANC Nurse. The patient's risk colour has been updated with these critical values." Select **Acknowledge & Close**.
5. You are taken back to the queue. The request moves to **Results sent**.

When results are sent, the mother's assessment, which was paused, unlocks for the nurse.

A request that is already **Results sent** opens as read-only under the heading **Results sent**.

## History

![Laboratory history](../.gitbook/assets/lab-history.png)

1. Open **Lab History**, headed **Laboratory History & Patient Search**. It lists completed results for your hospital. The top right shows how many are completed.
2. To find a mother, type in **Search by ID, National ID, Phone, or Pregnancy Number...**.
3. Each row shows **Completed On**, the **Patient**, a **Test Summary** and whether any result was **Critical?**.
4. Select **View Results** on a row to open the request and see its results.

If there are none you see "No completed laboratory results found."
