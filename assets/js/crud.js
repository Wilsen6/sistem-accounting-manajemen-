
document.addEventListener('DOMContentLoaded', function(){
  // Add action column to tables and attach handlers
  function makeActionButtons(rowId){
    return '<div class="btn-group" role="group" aria-label="Actions">'
      + '<button class="btn btn-sm btn-outline-primary btn-edit" data-id="'+rowId+'">Edit</button>'
      + '<button class="btn btn-sm btn-outline-danger btn-delete" data-id="'+rowId+'">Delete</button>'
      + '</div>';
  }

  // For each table on the page, ensure header has Action and add buttons to each body row
  document.querySelectorAll('table').forEach(function(tbl, tIndex){
    var thead = tbl.querySelector('thead');
    var tbody = tbl.querySelector('tbody');
    if(!thead || !tbody) return;
    // add Action header if missing
    var lastTh = thead.querySelector('tr').lastElementChild;
    if(!/action/i.test(lastTh.textContent)){
      var th = document.createElement('th');
      th.textContent = 'Action';
      thead.querySelector('tr').appendChild(th);
    }
    // add buttons to each row
    Array.from(tbody.querySelectorAll('tr')).forEach(function(row, rIndex){
      // use existing data-id or create one
      var rid = row.getAttribute('data-id') || ('row-'+tIndex+'-'+rIndex);
      row.setAttribute('data-id', rid);
      // append action cell if not present
      if(!/btn-edit/i.test(row.innerHTML)){
        var td = document.createElement('td');
        td.innerHTML = makeActionButtons(rid);
        row.appendChild(td);
      }
    });
  });

  // Event delegation for edit/delete
  document.body.addEventListener('click', function(e){
    var editBtn = e.target.closest('.btn-edit');
    var delBtn = e.target.closest('.btn-delete');
    if(editBtn){
      var id = editBtn.getAttribute('data-id');
      // find the row
      var row = document.querySelector('tr[data-id="'+id+'"]');
      if(!row) return;
      // collect cells except action
      var cells = Array.from(row.cells).slice(0, -1);
      // prompt user to edit each cell
      cells.forEach(function(cell, idx){
        var old = cell.textContent.trim();
        var newv = prompt('Edit field '+(idx+1), old);
        if(newv!==null) cell.textContent = newv;
      });
      // persist to localStorage simple key by table id
      persistTable(row.closest('table'));
    }else if(delBtn){
      var id = delBtn.getAttribute('data-id');
      var row = document.querySelector('tr[data-id="'+id+'"]');
      if(!row) return;
      if(confirm('Hapus baris ini?')) {
        var tbl = row.closest('table');
        row.parentNode.removeChild(row);
        persistTable(tbl);
      }
    }
  });

  // Persist table data (rows text) to localStorage under key derived from page+table index
  function persistTable(tbl){
    try{
      var rows = [];
      tbl.querySelectorAll('tbody tr').forEach(function(r){
        var cells = Array.from(r.cells).slice(0, -1).map(function(c){ return c.textContent.trim(); });
        rows.push({id: r.getAttribute('data-id'), cells: cells});
      });
      var key = 'crud_'+(location.pathname)+'_'+Array.prototype.indexOf.call(document.querySelectorAll('table'), tbl);
      localStorage.setItem(key, JSON.stringify(rows));
      console.log('Saved', key);
    }catch(e){ console.error(e); }
  }

  // Restore from storage if present
  document.querySelectorAll('table').forEach(function(tbl, tIndex){
    var key = 'crud_'+(location.pathname)+'_'+tIndex;
    var data = localStorage.getItem(key);
    if(!data) return;
    try{
      var rows = JSON.parse(data);
      var tbody = tbl.querySelector('tbody');
      if(!tbody) return;
      tbody.innerHTML = '';
      rows.forEach(function(r, idx){
        var tr = document.createElement('tr');
        tr.setAttribute('data-id', r.id || ('row-'+tIndex+'-'+idx));
        r.cells.forEach(function(c){
          var td = document.createElement('td'); td.textContent = c; tr.appendChild(td);
        });
        var tdA = document.createElement('td'); tdA.innerHTML = makeActionButtons(tr.getAttribute('data-id')); tr.appendChild(tdA);
        tbody.appendChild(tr);
      });
    }catch(e){ console.error('restore fail', e); }
  });

});
