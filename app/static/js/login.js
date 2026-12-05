document.addEventListener("DOMContentLoaded", async () => {
  const form = document.querySelector("#login-form");
  const feedback = document.querySelector("#login-feedback");
  const submit = document.querySelector("#login-submit");

  try {
    const user = await CampusAPI.currentUser();
    if (user) window.location.replace("/dashboard");
  } catch (error) {}

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    feedback.className = "alert alert-danger d-none";
    const email = form.elements.email.value.trim();
    const password = form.elements.password.value;
    if (!email || !password) {
      CampusAPI.showFeedback(feedback, ["Email and password are required."], "danger");
      return;
    }

    submit.disabled = true;
    submit.querySelector(".button-label").textContent = "Signing in...";
    try {
      await CampusAPI.login(email, password);
      window.location.assign("/dashboard");
    } catch (error) {
      CampusAPI.showFeedback(feedback, error.messages || ["Sign-in failed."]);
    } finally {
      submit.disabled = false;
      submit.querySelector(".button-label").textContent = "Sign in";
    }
  });
});
