# Turn on family login

You need a free Firebase project. It takes about 10 minutes, one time only. You do not need a bank card.

1. Open https://console.firebase.google.com and sign in with Google. Press **Create a project**. Name it `my-tilawat`. You can turn Google Analytics off.
2. Open **Authentication**, then **Get started**. Under **Sign-in method**, turn on **Google** and **Email/Password**.
3. In **Authentication**, open **Settings**, then **Authorized domains**. Add your website: `humna-saqib.github.io`
4. Open **Firestore Database**, then **Create database**. Choose a location near you and **Production mode**.
5. In Firestore, open **Rules**. Delete what is there, paste everything from [firestore.rules](firestore.rules), and press **Publish**. This keeps each person's data private.
6. Open **Project settings** (the gear icon). Under **Your apps**, press the **</>** web icon, name it `my-tilawat`, and register it. Firebase shows a block called `firebaseConfig`.
7. Put that block in `js/config.js` in place of `null`.

People who use email and password must tap a link in one email before their bookmark is stored online. Google accounts skip this.

The values in `firebaseConfig` are safe to publish. They only name the project. The rules in step 5 protect the data.

Never share a **service account key** or a file called `serviceAccount.json`. This website does not need one.
