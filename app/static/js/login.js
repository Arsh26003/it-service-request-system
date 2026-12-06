document.addEventListener("DOMContentLoaded", async () => {
  const form = document.querySelector("#login-form");
  const feedback = document.querySelector("#login-feedback");
  const submit = document.querySelector("#login-submit");
  const buttonLabel = submit.querySelector(".button-label");
  const buttonSpinner = submit.querySelector(".button-spinner");
  const emailInput = form.elements.email;
  const passwordInput = form.elements.password;

  try {
    const user = await CampusAPI.currentUser();
    if (user) window.location.replace("/dashboard");
  } catch (error) {}

  [emailInput, passwordInput].forEach((input) => {
    input.addEventListener("input", () => {
      const inputHasValidValue = input === emailInput
        ? Boolean(emailInput.value.trim()) && emailInput.validity.valid
        : Boolean(passwordInput.value);
      if (inputHasValidValue) input.removeAttribute("aria-invalid");
      if (emailInput.value.trim() && emailInput.validity.valid && passwordInput.value) {
        emailInput.removeAttribute("aria-invalid");
        passwordInput.removeAttribute("aria-invalid");
        feedback.className = "alert alert-danger d-none";
      }
    });
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    feedback.className = "alert alert-danger d-none";
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    if (!email || !password) {
      if (!email) emailInput.setAttribute("aria-invalid", "true");
      if (!password) passwordInput.setAttribute("aria-invalid", "true");
      CampusAPI.showFeedback(feedback, ["Email and password are required."], "danger");
      (email ? passwordInput : emailInput).focus();
      return;
    }
    if (!emailInput.validity.valid) {
      emailInput.setAttribute("aria-invalid", "true");
      CampusAPI.showFeedback(feedback, ["Enter a valid email address."], "danger");
      emailInput.focus();
      return;
    }

    submit.disabled = true;
    submit.setAttribute("aria-busy", "true");
    buttonLabel.textContent = "Signing in...";
    buttonSpinner.classList.remove("d-none");
    try {
      await CampusAPI.login(email, password);
      window.location.assign("/dashboard");
    } catch (error) {
      CampusAPI.showFeedback(feedback, error.messages || ["Sign-in failed."]);
    } finally {
      submit.disabled = false;
      submit.removeAttribute("aria-busy");
      buttonLabel.textContent = "Sign in";
      buttonSpinner.classList.add("d-none");
    }
  });
});
