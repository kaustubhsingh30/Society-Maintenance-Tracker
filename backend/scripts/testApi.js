const API_URL = 'http://localhost:5000/api';

async function runTests() {
  console.log('=== Society Maintenance Tracker API Integration Tests ===');

  try {
    // 1. Register Resident
    console.log('\n[Test 1] Registering a new resident...');
    const regRes = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Jane Resident',
        email: 'jane@society.com',
        password: 'password123',
        flatNumber: 'B-204',
      }),
    });
    const regData = await regRes.json();
    if (!regRes.ok) throw new Error(`Registration failed: ${regData.message}`);
    console.log('Resident registered successfully! Token generated.');
    const residentToken = regData.token;

    // 2. Login Resident
    console.log('\n[Test 2] Logging in as resident...');
    const loginRes = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'jane@society.com',
        password: 'password123',
      }),
    });
    const loginData = await loginRes.json();
    if (!loginRes.ok) throw new Error(`Login failed: ${loginData.message}`);
    console.log('Resident logged in successfully! Role:', loginData.user.role);

    // 3. Create Complaint
    console.log('\n[Test 3] Creating a new complaint (Plumbing)...');
    const compRes = await fetch(`${API_URL}/complaints`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${residentToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        category: 'Plumbing',
        description: 'Leaking pipe in the master bathroom. Water is dripping slowly.',
      }),
    });
    const compData = await compRes.json();
    if (!compRes.ok) throw new Error(`Create complaint failed: ${compData.message}`);
    console.log('Complaint created successfully!');
    console.log(`ID: ${compData._id || compData.id}`);
    console.log(`Status: ${compData.status}`);
    console.log(`History count: ${compData.history.length}`);
    console.log(`First History note: "${compData.history[0].note}"`);
    const complaintId = compData._id || compData.id;

    // 4. Get Resident's Complaints
    console.log("\n[Test 4] Getting resident's own complaints...");
    const mineRes = await fetch(`${API_URL}/complaints/mine`, {
      headers: { 'Authorization': `Bearer ${residentToken}` },
    });
    const mineData = await mineRes.json();
    if (!mineRes.ok) throw new Error(`Get mine failed: ${mineData.message}`);
    console.log(`Successfully fetched resident complaints. Found: ${mineData.length}`);
    console.log(`Category: ${mineData[0].category}, Status: ${mineData[0].status}`);

    // 5. Login Admin
    console.log('\n[Test 5] Logging in as Admin...');
    const adminLoginRes = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@society.com',
        password: 'admin123',
      }),
    });
    const adminLoginData = await adminLoginRes.json();
    if (!adminLoginRes.ok) throw new Error(`Admin login failed: ${adminLoginData.message}`);
    console.log('Admin logged in successfully! Role:', adminLoginData.user.role);
    const adminToken = adminLoginData.token;

    // 6. Get All Complaints (Admin) with filter
    console.log('\n[Test 6] Admin fetching all complaints (filter category = Plumbing)...');
    const allRes = await fetch(`${API_URL}/complaints?category=Plumbing`, {
      headers: { 'Authorization': `Bearer ${adminToken}` },
    });
    const allData = await allRes.json();
    if (!allRes.ok) throw new Error(`Admin get complaints failed: ${allData.message}`);
    console.log(`Fetched complaints count: ${allData.length}`);
    console.log(`IsOverdue computed property: ${allData[0].isOverdue}`);

    // 7. Update Priority (Admin)
    console.log('\n[Test 7] Admin updating complaint priority to High...');
    const prioRes = await fetch(`${API_URL}/complaints/${complaintId}/priority`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ priority: 'High' }),
    });
    const prioData = await prioRes.json();
    if (!prioRes.ok) throw new Error(`Priority update failed: ${prioData.message}`);
    console.log('Priority updated successfully! New Priority:', prioData.priority);

    // 8. Update Status (Admin)
    console.log('\n[Test 8] Admin updating complaint status to In Progress...');
    const statusRes = await fetch(`${API_URL}/complaints/${complaintId}/status`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        status: 'In Progress',
        note: 'Plumber assigned, will visit B-204 this afternoon.',
      }),
    });
    const statusData = await statusRes.json();
    if (!statusRes.ok) throw new Error(`Status update failed: ${statusData.message}`);
    console.log('Status updated successfully! New Status:', statusData.status);
    console.log(`History count: ${statusData.history.length}`);
    console.log('Latest history entry:', statusData.history[statusData.history.length - 1]);

    // 9. Post Notice (Admin)
    console.log('\n[Test 9] Admin posting important notice...');
    const noticeRes = await fetch(`${API_URL}/notices`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: 'Maintenance Scheduled',
        content: 'Water supply will be suspended tomorrow from 10 AM to 12 PM for plumbing maintenance.',
        isImportant: true,
      }),
    });
    const noticeData = await noticeRes.json();
    if (!noticeRes.ok) throw new Error(`Post notice failed: ${noticeData.message}`);
    console.log('Notice posted successfully! Title:', noticeData.title);
    console.log('Important flag:', noticeData.isImportant);

    // 10. Get Notices
    console.log('\n[Test 10] Fetching all notices...');
    const getNoticesRes = await fetch(`${API_URL}/notices`, {
      headers: { 'Authorization': `Bearer ${residentToken}` },
    });
    const noticesData = await getNoticesRes.json();
    if (!getNoticesRes.ok) throw new Error(`Get notices failed: ${noticesData.message}`);
    console.log(`Successfully fetched notices. Count: ${noticesData.length}`);
    console.log('Top notice isImportant:', noticesData[0].isImportant);

    // 11. Admin Dashboard Metrics
    console.log('\n[Test 11] Admin fetching dashboard metrics...');
    const dashRes = await fetch(`${API_URL}/dashboard`, {
      headers: { 'Authorization': `Bearer ${adminToken}` },
    });
    const dashData = await dashRes.json();
    if (!dashRes.ok) throw new Error(`Get dashboard failed: ${dashRes.message}`);
    console.log('Dashboard metrics:', JSON.stringify(dashData.metrics, null, 2));
    console.log('Category Counts:', JSON.stringify(dashData.categoryCounts, null, 2));

    console.log('\n=== ALL API TESTS PASSED SUCCESSFULLY! ===');
  } catch (error) {
    console.error('\n❌ Test execution failed:', error.message);
  }
}

runTests();
