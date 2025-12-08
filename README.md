## Quiz App

A web app for creating and taking quizzes. I named the project as "**CodeBench**", just so it has a placeholder name.

**Note:** This project is an assessment submitted as part of my application process.

**Make sure the updated backend is running since this webapp uses 2 new APIs that isn't available in the original version of the backend**

### Instructions for running the app locally

Clone the repository and navigate to the project folder.

Install dependencies:
```bash
npm install
```

Start the development server:
```bash
npm run dev
```


Open the app in your browser at http://localhost:3000.

### Architecture decisions and trade-offs

- **No user accounts**: Anyone can create or take quizzes without logging in.

    - Limitation: A user can make multiple attempts for the same question.

    - Workaround: Each attempt gets a reference number as the only identifier.

- **Quizzes are immutable**: Once created, quizzes cannot be edited.

    - Simplifies backend logic since there’s no authorization.

- **Bulk update API (**```/reorder```**)**:

    - Drag-and-drop reordering can affect multiple questions at once.

    - Bulk API reduces multiple calls for efficiency.

- **Result viewing API (**```/attempts/:id/result```**)**:

    - Allows quiz creators to view results at any time.

    - Existing way of getting results is only through the response of submit attempt API.

### Anti-cheat implementation

- Monitors **copy, paste, tab change, and window unfocused** events.

- Event recording occurs only while a quiz is ongoing.

- Records the **event type, question number, and number of occurrences** per question.

## Deployed on a temporary server

I also deployed it on a temporary server. You can view it here: http://195.35.7.181:3000

Here's a "code" of the sample quiz I made: 2225

Just click "Take Quiz" and enter the code.
