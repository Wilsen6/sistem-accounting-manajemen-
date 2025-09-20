// AJMS simple SPA-like behavior: data in localStorage
const storage = {
  groups: JSON.parse(localStorage.getItem('ajms_groups') || '[]'),
  accounts: JSON.parse(localStorage.getItem('ajms_accounts') || '[]'),
  users: JSON.parse(localStorage.getItem('ajms_users') || '[]'),
  journals: JSON.parse(localStorage.getItem('ajms_journals') || '[]'),
  settings: JSON.parse(localStorage.getItem('ajms_settings') || '{}')
};

function saveAll() {
  localStorage.setItem('ajms_groups', JSON.stringify(storage.groups));
  localStorage.setItem('ajms_accounts', JSON.stringify(storage.accounts));
  localStorage.setItem('ajms_users', JSON.stringify(storage.users));
  localStorage.setItem('ajms_journals', JSON.stringify(storage.journals));
  localStorage.setItem('ajms_settings', JSON.stringify(storage.settings));
}

// helper id
function nid(prefix = 'id') {
  return prefix + Date.now() + Math.floor(Math.random() * 999);
}

// init sample data if empty
if (storage.groups.length === 0) {
  const names = ['Assets', 'Dividend', 'Equity', 'Expenses', 'Liabilities', 'Revenue'];
  names.forEach((n, i) => storage.groups.push({
    id: nid('g'),
    name: n,
    desc: n,
    type: i % 2 ? 'Debit' : 'Credit',
    status: 'Active',
    created: new Date().toISOString()
  }));
  saveAll();
}

if (storage.accounts.length === 0) {
  const sample = ['Cash', 'Accounts Receivable', 'Commissions earned', 'Office salaries expense'];
  sample.forEach((s, i) => storage.accounts.push({
    id: nid('a'),
    name: s,
    desc: s,
    groupId: storage.groups[i % storage.groups.length].id,
    status: 'Active',
    created: new Date().toISOString()
  }));
  saveAll();
}

if (storage.users.length === 0) {
  storage.users.push({
    id: nid('u'),
    name: 'Claire Blake',
    username: 'cblake',
    type: 'Staff'
  });
  saveAll();
}

// utility to format date
function fmtDate(d) {
  if (!d) return '';
  const dt = new Date(d);
  return dt.toLocaleDateString('en-GB', { year: 'numeric', month: 'short', day: '2-digit' });
}

// populate dashboard stats
function populateStats() {
  const elg = document.getElementById('stat-groups');
  if (elg) elg.textContent = storage.groups.length;
  const ela = document.getElementById('stat-accounts');
  if (ela) ela.textContent = storage.accounts.length;
  const elj = document.getElementById('stat-journals');
  if (elj) elj.textContent = storage.journals.length;
}

// Global variables to track editing
let currentGroupId = null;
let currentAccountId = null;
let currentUserId = null;
let currentJournalId = null;

// --- GROUPS PAGE ---
function renderGroups() {
  const tb = document.querySelector('#groupsTable tbody');
  if (!tb) return;
  tb.innerHTML = '';

  storage.groups.forEach((g, i) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${i + 1}</td>
      <td>${fmtDate(g.created)}</td>
      <td>${g.name}</td>
      <td>${g.desc}</td>
      <td>${g.type}</td>
      <td>${g.status || 'Active'}</td>
      <td>
        <button class="btn" data-id="${g.id}" data-act="menu">Action ▾</button>
      </td>
    `;
    tb.appendChild(tr);

    // Attach event to show dropdown
    const menuBtn = tr.querySelector('.btn[data-act="menu"]');
    if (menuBtn) {
      menuBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        document.querySelectorAll('.action-dropdown').forEach(el => el.remove());

        const dropdown = document.createElement('div');
        dropdown.className = 'action-dropdown';
        dropdown.innerHTML = `
          <button class="btn" data-id="${g.id}" data-act="edit">Edit</button>
          <button class="btn" data-id="${g.id}" data-act="delete">Delete</button>
        `;
        tr.appendChild(dropdown);

        // Position dropdown
        const rect = menuBtn.getBoundingClientRect();
        dropdown.style.top = (rect.bottom + window.scrollY - 5) + 'px';
        dropdown.style.left = (rect.left + window.scrollX) + 'px';

        // Close dropdown on click outside
        setTimeout(() => {
          document.addEventListener('click', function closeDropdown(e) {
            if (!dropdown.contains(e.target) && e.target !== menuBtn) {
              dropdown.remove();
              document.removeEventListener('click', closeDropdown);
            }
          });
        }, 0);

        // Handle Edit & Delete
        dropdown.querySelectorAll('button').forEach(btn => {
          btn.addEventListener('click', (e) => {
            const act = e.target.getAttribute('data-act');
            const id = e.target.getAttribute('data-id');
            dropdown.remove();

            if (act === 'edit') {
              const group = storage.groups.find(grp => grp.id === id);
              if (!group) return;

              currentGroupId = id;
              document.getElementById('g_name').value = group.name;
              document.getElementById('g_desc').value = group.desc;
              document.getElementById('g_type').value = group.type;
              document.getElementById('groupModalTitle').textContent = 'Edit Group';
              showModal('groupModal', true);

            } else if (act === 'delete') {
              if (confirm('Are you sure you want to delete this group?')) {
                // Check if used by any account
                const used = storage.accounts.some(a => a.groupId === id);
                if (used) {
                  alert('Cannot delete group: still used by accounts.');
                  return;
                }

                storage.groups = storage.groups.filter(grp => grp.id !== id);
                saveAll();
                renderGroups();
                populateGroupSelect();
                populateStats();
              }
            }
          });
        });
      });
    }
  });
}

// --- ACCOUNTS PAGE ---
function renderAccounts() {
  const tb = document.querySelector('#accountsTable tbody');
  if (!tb) return;
  tb.innerHTML = '';

  storage.accounts.forEach((a, i) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${i + 1}</td>
      <td>${fmtDate(a.created)}</td>
      <td>${a.name}</td>
      <td>${a.desc}</td>
      <td>${a.status || 'Active'}</td>
      <td>
        <button class="btn" data-id="${a.id}" data-act="menu">Action ▾</button>
      </td>
    `;
    tb.appendChild(tr);

    // Attach event to show dropdown
    const menuBtn = tr.querySelector('.btn[data-act="menu"]');
    if (menuBtn) {
      menuBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        document.querySelectorAll('.action-dropdown').forEach(el => el.remove());

        const dropdown = document.createElement('div');
        dropdown.className = 'action-dropdown';
        dropdown.innerHTML = `
          <button class="btn" data-id="${a.id}" data-act="edit">Edit</button>
          <button class="btn" data-id="${a.id}" data-act="delete">Delete</button>
        `;
        tr.appendChild(dropdown);

        // Position dropdown
        const rect = menuBtn.getBoundingClientRect();
        dropdown.style.top = (rect.bottom + window.scrollY - 5) + 'px';
        dropdown.style.left = (rect.left + window.scrollX) + 'px';

        // Close dropdown on click outside
        setTimeout(() => {
          document.addEventListener('click', function closeDropdown(e) {
            if (!dropdown.contains(e.target) && e.target !== menuBtn) {
              dropdown.remove();
              document.removeEventListener('click', closeDropdown);
            }
          });
        }, 0);

        // Handle Edit & Delete
        dropdown.querySelectorAll('button').forEach(btn => {
          btn.addEventListener('click', (e) => {
            const act = e.target.getAttribute('data-act');
            const id = e.target.getAttribute('data-id');
            dropdown.remove();

            if (act === 'edit') {
              const account = storage.accounts.find(acc => acc.id === id);
              if (!account) return;

              currentAccountId = id;
              document.getElementById('a_name').value = account.name;
              document.getElementById('a_desc').value = account.desc;
              document.getElementById('a_group').value = account.groupId;
              document.getElementById('accountModalTitle').textContent = 'Edit Account';
              showModal('accountModal', true);

            } else if (act === 'delete') {
              if (confirm('Are you sure you want to delete this account?')) {
                // Check if used in any journal
                const used = storage.journals.some(j => 
                  j.lines.some(l => l.account === account.name)
                );
                if (used) {
                  alert('Cannot delete account: still used in journal entries.');
                  return;
                }

                storage.accounts = storage.accounts.filter(acc => acc.id !== id);
                saveAll();
                renderAccounts();
                populateGroupSelect();
                populateStats();
              }
            }
          });
        });
      });
    }
  });
}

// --- USERS PAGE ---
function renderUsers() {
  const tb = document.querySelector('#usersTable tbody');
  if (!tb) return;
  tb.innerHTML = '';

  storage.users.forEach((u, i) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${i + 1}</td>
      <td><img src='' alt='avatar' style='width:36px;height:36px;border-radius:50%'></td>
      <td>${u.name}</td>
      <td>${u.username}</td>
      <td>${u.type}</td>
      <td>
        <button class="btn" data-id="${u.id}" data-act="menu">Action ▾</button>
      </td>
    `;
    tb.appendChild(tr);

    // Attach event to show dropdown
    const menuBtn = tr.querySelector('.btn[data-act="menu"]');
    if (menuBtn) {
      menuBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        document.querySelectorAll('.action-dropdown').forEach(el => el.remove());

        const dropdown = document.createElement('div');
        dropdown.className = 'action-dropdown';
        dropdown.innerHTML = `
          <button class="btn" data-id="${u.id}" data-act="edit">Edit</button>
          <button class="btn" data-id="${u.id}" data-act="delete">Delete</button>
        `;
        tr.appendChild(dropdown);

        // Position dropdown
        const rect = menuBtn.getBoundingClientRect();
        dropdown.style.top = (rect.bottom + window.scrollY - 5) + 'px';
        dropdown.style.left = (rect.left + window.scrollX) + 'px';

        // Close dropdown on click outside
        setTimeout(() => {
          document.addEventListener('click', function closeDropdown(e) {
            if (!dropdown.contains(e.target) && e.target !== menuBtn) {
              dropdown.remove();
              document.removeEventListener('click', closeDropdown);
            }
          });
        }, 0);

        // Handle Edit & Delete
        dropdown.querySelectorAll('button').forEach(btn => {
          btn.addEventListener('click', (e) => {
            const act = e.target.getAttribute('data-act');
            const id = e.target.getAttribute('data-id');
            dropdown.remove();

            if (act === 'edit') {
              const user = storage.users.find(usr => usr.id === id);
              if (!user) return;

              currentUserId = id;
              document.getElementById('u_name').value = user.name;
              document.getElementById('u_username').value = user.username;
              document.getElementById('u_type').value = user.type;
              document.getElementById('userModalTitle').textContent = 'Edit User';
              showModal('userModal', true);

            } else if (act === 'delete') {
              if (confirm('Are you sure you want to delete this user?')) {
                storage.users = storage.users.filter(usr => usr.id !== id);
                saveAll();
                renderUsers();
              }
            }
          });
        });
      });
    }
  });
}

// Populate Group Select (for journal modal)
function populateGroupSelect() {
  const sel = document.getElementById('a_group');
  if (!sel) return;

  sel.innerHTML = '<option value="">Please select group</option>';
  storage.groups.forEach(g =>
    sel.insertAdjacentHTML('beforeend', `<option value="${g.id}">${g.name}</option>`)
  );
}

// Populate Account Select — TAMPILKAN SEMUA AKUN, TANPA FILTER
function populateAccountSelect() {
  const sel = document.getElementById('je_account');
  if (!sel) return;

  sel.innerHTML = '<option value="">Please select account</option>';
  storage.accounts.forEach(a =>
    sel.insertAdjacentHTML('beforeend', `<option value="${a.id}">${a.name}</option>`)
  );
}

// --- JOURNALS PAGE ---
function renderJournals() {
  const tb = document.querySelector('#journalTable tbody');
  if (!tb) return;
  tb.innerHTML = '';

  storage.journals.forEach(j => {
    let debit = 0, credit = 0;
    j.lines.forEach(l => {
      debit += l.debit;
      credit += l.credit;
    });

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${fmtDate(j.date)}</td>
      <td>${j.code || '---'}</td>
      <td>${j.desc || ''}</td>
      <td>${debit.toLocaleString()}</td>
      <td>${credit.toLocaleString()}</td>
      <td>${j.encodedBy || 'admin'}</td>
      <td>
        <button class="btn" data-id="${j.id}" data-act="menu">Action ▾</button>
      </td>
    `;
    tb.appendChild(tr);

    // Attach event to show dropdown
    const menuBtn = tr.querySelector('.btn[data-act="menu"]');
    if (menuBtn) {
      menuBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        document.querySelectorAll('.action-dropdown').forEach(el => el.remove());

        const dropdown = document.createElement('div');
        dropdown.className = 'action-dropdown';
        dropdown.innerHTML = `
          <button class="btn" data-id="${j.id}" data-act="edit">Edit</button>
          <button class="btn" data-id="${j.id}" data-act="delete">Delete</button>
        `;
        tr.appendChild(dropdown);

        // Position dropdown
        const rect = menuBtn.getBoundingClientRect();
        dropdown.style.top = (rect.bottom + window.scrollY - 5) + 'px';
        dropdown.style.left = (rect.left + window.scrollX) + 'px';

        // Close dropdown on click outside
        setTimeout(() => {
          document.addEventListener('click', function closeDropdown(e) {
            if (!dropdown.contains(e.target) && e.target !== menuBtn) {
              dropdown.remove();
              document.removeEventListener('click', closeDropdown);
            }
          });
        }, 0);

        // Handle Edit & Delete
        dropdown.querySelectorAll('button').forEach(btn => {
          btn.addEventListener('click', (e) => {
            const act = e.target.getAttribute('data-act');
            const id = e.target.getAttribute('data-id');
            dropdown.remove();

            if (act === 'edit') {
              const journal = storage.journals.find(j => j.id === id);
              if (!journal) return;

              currentJournalId = id;
              document.getElementById('je_date').value = journal.date;
              document.getElementById('je_desc').value = journal.desc;
              const tbody = document.getElementById('je_lines').querySelector('tbody');
              tbody.innerHTML = '';

              journal.lines.forEach(line => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                  <td>${line.account}</td>
                  <td>${line.group}</td>
                  <td>${line.debit}</td>
                  <td>${line.credit}</td>
                  <td><button class='btn' data-act='del'>Del</button></td>
                `;
                tbody.appendChild(tr);

                tr.querySelector('button[data-act=del]').addEventListener('click', () => {
                  tr.remove();
                });
              });

              document.getElementById('journalModalTitle').textContent = 'Edit Journal Entry';
              showModal('journalModal', true);

            } else if (act === 'delete') {
              if (confirm('Are you sure you want to delete this journal entry?')) {
                storage.journals = storage.journals.filter(j => j.id !== id);
                saveAll();
                renderJournals();
                renderTrialBalance();
                renderWorkingTrial();
                populateStats();
              }
            }
          });
        });
      });
    }
  });
}

// Trial balance render
function renderTrialBalance() {
  const tb = document.querySelector('#tb_table tbody');
  if (!tb) return;
  tb.innerHTML = '';
  let td = 0, tc = 0;
  storage.journals.forEach(j => {
    let debit = 0, credit = 0;
    j.lines.forEach(l => {
      debit += l.debit;
      credit += l.credit;
    });
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${fmtDate(j.date)}</td><td>${j.code || ''}</td><td>${j.desc || ''}</td><td>${debit.toLocaleString()}</td><td>${credit.toLocaleString()}</td>`;
    tb.appendChild(tr);
    td += debit;
    tc += credit;
  });
  const eld = document.getElementById('tb_debit');
  const elc = document.getElementById('tb_credit');
  if (eld) eld.textContent = td.toLocaleString();
  if (elc) elc.textContent = tc.toLocaleString();
}

// Working trial render - simplified
function renderWorkingTrial() {
  const tb = document.querySelector('#wt_table tbody');
  if (!tb) return;
  tb.innerHTML = '';
  let total = 0;
  storage.journals.forEach(j => {
    let amt = j.lines.reduce((s, l) => s + Math.abs(l.debit - l.credit), 0);
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${fmtDate(j.date)}</td><td>${j.desc || ''}</td><td>${j.code || ''}</td><td>${amt.toLocaleString()}</td>`;
    tb.appendChild(tr);
    total += amt;
  });
  const el = document.getElementById('wt_total');
  if (el) el.textContent = total.toLocaleString();
}

// Modal helper
function showModal(id, show = true) {
  const m = document.getElementById(id);
  if (!m) return;
  m.setAttribute('aria-hidden', show ? 'false' : 'true');
  if (show) m.scrollTop = 0;
}

function hideModal(id) {
  showModal(id, false);
}

// Wire UI after DOM loaded
window.addEventListener('DOMContentLoaded', () => {
  populateStats();
  renderGroups();
  renderAccounts();
  renderUsers();
  renderJournals();
  renderTrialBalance();
  renderWorkingTrial();
  populateGroupSelect();
  populateAccountSelect(); // <-- Isi semua akun tanpa filter

  // --- Groups UI ---
  const addG = document.getElementById('addGroupBtn');
  if (addG) addG.addEventListener('click', () => {
    currentGroupId = null;
    document.getElementById('groupModalTitle').textContent = 'Add Group';
    document.getElementById('g_name').value = '';
    document.getElementById('g_desc').value = '';
    document.getElementById('g_type').value = 'Debit';
    showModal('groupModal', true);
  });

  const gsave = document.getElementById('g_save');
  if (gsave) gsave.addEventListener('click', () => {
    const name = document.getElementById('g_name').value.trim();
    const desc = document.getElementById('g_desc').value.trim();
    const type = document.getElementById('g_type').value;
    if (!name) return alert('Name required');

    if (currentGroupId) {
      const idx = storage.groups.findIndex(g => g.id === currentGroupId);
      if (idx !== -1) {
        storage.groups[idx] = {
          ...storage.groups[idx],
          name,
          desc,
          type
        };
      }
    } else {
      const g = {
        id: nid('g'),
        name,
        desc,
        type,
        status: 'Active',
        created: new Date().toISOString()
      };
      storage.groups.push(g);
    }

    saveAll();
    renderGroups();
    populateGroupSelect();
    populateStats();
    hideModal('groupModal');
  });

  const gcancel = document.getElementById('g_cancel');
  if (gcancel) gcancel.addEventListener('click', () => hideModal('groupModal'));

  // --- Account UI ---
  const addA = document.getElementById('addAccountBtn');
  if (addA) addA.addEventListener('click', () => {
    currentAccountId = null;
    document.getElementById('accountModalTitle').textContent = 'Add Account';
    document.getElementById('a_name').value = '';
    document.getElementById('a_desc').value = '';
    document.getElementById('a_group').value = '';
    showModal('accountModal', true);
  });

  const asave = document.getElementById('a_save');
  if (asave) asave.addEventListener('click', () => {
    const name = document.getElementById('a_name').value.trim();
    const desc = document.getElementById('a_desc').value.trim();
    const groupId = document.getElementById('a_group').value;

    if (!name) return alert('Account name required');
    if (!groupId) return alert('Please select a group');

    if (currentAccountId) {
      const idx = storage.accounts.findIndex(a => a.id === currentAccountId);
      if (idx !== -1) {
        storage.accounts[idx] = {
          ...storage.accounts[idx],
          name,
          desc,
          groupId
        };
      }
    } else {
      const a = {
        id: nid('a'),
        name,
        desc,
        groupId,
        status: 'Active',
        created: new Date().toISOString()
      };
      storage.accounts.push(a);
    }

    saveAll();
    renderAccounts();
    populateAccountSelect(); // <-- update dropdown account
    populateGroupSelect();
    populateStats();
    hideModal('accountModal');
  });

  const acancel = document.getElementById('a_cancel');
  if (acancel) acancel.addEventListener('click', () => hideModal('accountModal'));

  // --- User UI ---
  const addU = document.getElementById('addUserBtn');
  if (addU) addU.addEventListener('click', () => {
    currentUserId = null;
    document.getElementById('userModalTitle').textContent = 'Add User';
    document.getElementById('u_name').value = '';
    document.getElementById('u_username').value = '';
    document.getElementById('u_type').value = 'Staff';
    showModal('userModal', true);
  });

  const usave = document.getElementById('u_save');
  if (usave) usave.addEventListener('click', () => {
    const name = document.getElementById('u_name').value.trim();
    const username = document.getElementById('u_username').value.trim();
    const type = document.getElementById('u_type').value;
    if (!name || !username) return alert('Name and username required');

    if (currentUserId) {
      const idx = storage.users.findIndex(u => u.id === currentUserId);
      if (idx !== -1) {
        storage.users[idx] = {
          ...storage.users[idx],
          name,
          username,
          type
        };
      }
    } else {
      storage.users.push({
        id: nid('u'),
        name,
        username,
        type
      });
    }

    saveAll();
    renderUsers();
    hideModal('userModal');
  });

  const ucancel = document.getElementById('u_cancel');
  if (ucancel) ucancel.addEventListener('click', () => hideModal('userModal'));

  // --- Journal UI ---
  const addJeBtn = document.getElementById('addJournalBtn');
  if (addJeBtn) addJeBtn.addEventListener('click', () => {
    currentJournalId = null;
    document.getElementById('journalModalTitle').textContent = 'Add New Journal Entry';
    document.getElementById('je_lines').querySelector('tbody').innerHTML = '';
    document.getElementById('je_date').valueAsDate = new Date();
    document.getElementById('je_desc').value = '';
    document.getElementById('je_amount').value = 0;
    document.getElementById('je_type').value = 'debit';
    document.getElementById('a_group').value = ''; // Reset group selection
    populateAccountSelect(); // Pastikan semua akun muncul
    showModal('journalModal', true);
  });

  const je_add_line = document.getElementById('je_add_line');
  if (je_add_line) je_add_line.addEventListener('click', () => {
    const acc = document.getElementById('je_account').value;
    const accObj = storage.accounts.find(a => a.id === acc);
    if (!accObj) return alert('Select account');

    // Ambil group dari dropdown group, BUKAN dari akun
    const groupId = document.getElementById('a_group').value;
    const groupObj = storage.groups.find(g => g.id === groupId);
    const groupName = groupObj ? groupObj.name : 'No Group Selected';

    if (!groupId) return alert('Please select Account Group first');

    const amount = parseFloat(document.getElementById('je_amount').value) || 0;
    const type = document.getElementById('je_type').value;

    const tbody = document.getElementById('je_lines').querySelector('tbody');
    const debit = type === 'debit' ? amount : 0;
    const credit = type === 'credit' ? amount : 0;

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${accObj.name}</td>
      <td>${groupName}</td>
      <td>${debit}</td>
      <td>${credit}</td>
      <td><button class='btn' data-act='del'>Del</button></td>
    `;
    tbody.appendChild(tr);

    tr.querySelector('button[data-act=del]').addEventListener('click', () => {
      tr.remove();
    });

    // Reset amount for next input
    document.getElementById('je_amount').value = 0;
    document.getElementById('je_amount').focus();
  });

  const je_save = document.getElementById('je_save');
  if (je_save) je_save.addEventListener('click', () => {
    const date = document.getElementById('je_date').value;
    const desc = document.getElementById('je_desc').value.trim();
    const rows = Array.from(document.getElementById('je_lines').querySelectorAll('tbody tr'));
    if (rows.length === 0) return alert('Add at least one line');

    const lines = rows.map(r => {
      const tds = r.querySelectorAll('td');
      return {
        account: tds[0].textContent,
        group: tds[1].textContent, // <-- Diambil dari pilihan dropdown group
        debit: parseFloat(tds[2].textContent) || 0,
        credit: parseFloat(tds[3].textContent) || 0
      };
    });

    if (currentJournalId) {
      const idx = storage.journals.findIndex(j => j.id === currentJournalId);
      if (idx !== -1) {
        storage.journals[idx] = {
          ...storage.journals[idx],
          date,
          desc,
          lines
        };
      }
    } else {
      const j = {
        id: nid('j'),
        date,
        desc,
        lines,
        code: 'JRN-' + (storage.journals.length + 1).toString().padStart(6, '0'),
        encodedBy: 'admin'
      };
      storage.journals.push(j);
    }

    saveAll();
    renderJournals();
    renderTrialBalance();
    renderWorkingTrial();
    populateStats();
    hideModal('journalModal');
  });

  const je_cancel = document.getElementById('je_cancel');
  if (je_cancel) je_cancel.addEventListener('click', () => hideModal('journalModal'));

  // --- Filter buttons ---
  const tbFilter = document.getElementById('tb_filter');
  if (tbFilter) tbFilter.addEventListener('click', () => renderTrialBalance());

  const wtFilter = document.getElementById('wt_filter');
  if (wtFilter) wtFilter.addEventListener('click', () => renderWorkingTrial());

  // --- Settings ---
  const ssave = document.getElementById('s_save');
  if (ssave) ssave.addEventListener('click', () => {
    const name = document.getElementById('s_name').value.trim();
    const short = document.getElementById('s_short').value.trim();
    storage.settings.name = name;
    storage.settings.short = short;
    saveAll();
    alert('Settings saved');
  });
});