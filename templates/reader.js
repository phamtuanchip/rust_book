'use strict';

const navigation = document.querySelector('.sidebar');
if (navigation) {
  const narrow = window.matchMedia('(max-width: 800px)');
  const setMenu = (event) => { navigation.open = !event.matches; };
  setMenu(narrow);
  narrow.addEventListener('change', setMenu);
}

if (navigator.clipboard?.writeText) {
  for (const code of document.querySelectorAll('article pre > code')) {
    const tools = document.createElement('div');
    tools.className = 'code-tools';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy-code';
    button.textContent = 'Sao chép';
    const status = document.createElement('span');
    status.className = 'copy-status';
    status.setAttribute('role', 'status');
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(code.textContent);
        status.textContent = 'Đã sao chép.';
      } catch {
        status.textContent = 'Chưa sao chép được. Hãy chọn và sao chép đoạn bên dưới.';
      }
    });
    tools.append(button, status);
    code.parentElement.before(tools);
  }
}
