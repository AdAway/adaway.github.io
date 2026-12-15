import { toHosts, toJSON } from "./rules.js";

const hosts = document.querySelector("#hosts");
const json = document.querySelector("#json");

function clearMessages() {
  document.querySelectorAll('[role="status"]').forEach(status => status.textContent = "");
}

function connect(button, input, output, convert) {
  const editor = input.closest(".editor");
  const message = editor.querySelector('[role="status"]');
  const copy = editor.querySelector(".copy");
  button.disabled = false;
  button.addEventListener("click", () => {
    clearMessages();
    try {
      output.value = convert(input.value);
      output.dispatchEvent(new Event("input"));
      output.focus();
      output.select();
      output.closest(".editor").querySelector('[role="status"]').textContent = "Converted and ready to copy.";
    } catch (error) {
      input.setAttribute("aria-invalid", "true");
      message.textContent = error.message;
    }
  });

  input.addEventListener("input", () => {
    input.removeAttribute("aria-invalid");
    clearMessages();
    copy.disabled = !input.value;
  });
  copy.disabled = !input.value;
  copy.addEventListener("click", async () => {
    clearMessages();
    try {
      await navigator.clipboard.writeText(input.value);
      message.textContent = "Copied to clipboard.";
    } catch {
      input.focus();
      input.select();
      message.textContent = "Text selected. Use your device’s Copy command.";
    }
  });
}

connect(document.querySelector("#to-json"), hosts, json, toJSON);
connect(document.querySelector("#to-hosts"), json, hosts, toHosts);
