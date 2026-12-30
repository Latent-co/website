import type { Metadata } from "next";
import Link from "next/link";
import Wordmark from "@/components/ui/Wordmark";

export const metadata: Metadata = {
  title: "Privacy Policy — Latent",
  description:
    "How Latent collects, uses, discloses, and protects your information.",
};

export default function PrivacyPolicy() {
  return (
    <main className="mx-auto max-w-3xl px-6 pb-28 pt-10">
      {/* Lightweight header — wordmark links home. */}
      <header className="flex items-center justify-between">
        <Link href="/" aria-label="Back to home">
          <Wordmark size="text-xl" />
        </Link>
        <Link
          href="/"
          className="text-sm text-paper-dim transition-colors hover:text-gold"
        >
          ← Back to home
        </Link>
      </header>

      <div className="rule-fade my-10" />

      <article className="privacy-prose">
        <h1 className="font-kalix text-4xl tracking-tight text-paper sm:text-5xl">
          Latent Privacy Policy
        </h1>
        <p className="mt-4 text-sm uppercase tracking-[0.14em] text-paper-faint">
          Effective Date: December 30, 2026
        </p>

        <p>
          Latent (&ldquo;Latent,&rdquo; &ldquo;we,&rdquo; &ldquo;us,&rdquo; or
          &ldquo;our&rdquo;) respects your privacy and is committed to protecting
          your personal information. This Privacy Policy explains how we collect,
          use, disclose, and protect information when you use our mobile
          application, website, and related services (collectively, the
          &ldquo;Platform&rdquo;).
        </p>
        <p>
          The Android test version stores your sessions on your phone. See
          the{" "}
          <a href="/privacy/android">Latent for Android Privacy Policy</a> for
          details about that version.
        </p>
        <p>
          Latent is operated by Weaive, Inc., doing business as Latent, 501
          Folsom St, Floor 1, San Francisco, CA 94105, United States. Weaive,
          Inc. is responsible for your personal information under this Privacy
          Policy.
        </p>
        <p>
          By using the Platform, you consent to the practices described in this
          Privacy Policy.
        </p>

        <h2>1. Information We Collect</h2>
        <p>
          We collect information necessary to provide, maintain, and improve the
          Platform.
        </p>

        <h3>a. Personal Information</h3>
        <p>Depending on how you use Latent, we may collect:</p>
        <ul>
          <li>Name, username, and email address</li>
          <li>Account credentials and authentication information</li>
          <li>
            Your birthday, which you enter when you sign up, and the age range we
            work out from it (13&ndash;17 or 18 and over). Your birthday is never
            shown on your profile or to anyone else on Latent.
          </li>
          <li>Profile information you choose to provide</li>
          <li>
            Information contained in posts, activities, tags, comments, or other
            content you submit
          </li>
          <li>
            Direct messages you send to friends, along with comments, kudos, and
            nudges you share with them
          </li>
        </ul>

        <h3>b. Focus Session and Productivity Data</h3>
        <p>
          Latent is designed to help users track and understand their
          productivity. We may collect:
        </p>
        <ul>
          <li>Focus session start and end times</li>
          <li>Activities or categories associated with a session</li>
          <li>Productivity and session history</li>
          <li>Timelapse recordings or images captured during focus sessions</li>
          <li>
            Automatically generated session summaries, insights, or statistics
          </li>
          <li>
            Information you voluntarily provide about your productivity or
            activities
          </li>
        </ul>

        <h3>c. Camera and Device Information</h3>
        <p>
          If you enable camera functionality, Latent may access your
          device&rsquo;s camera to record focus sessions and create timelapse
          content.
        </p>
        <p>
          Camera access is controlled through your device&rsquo;s permissions.
          Latent does not access your camera when you have not granted the
          applicable permission or when you are not using a feature that requires
          camera access.
        </p>
        <p>
          We may also collect device information such as device type, operating
          system, app version, IP address, and identifiers necessary to operate,
          secure, and troubleshoot the Platform.
        </p>

        <h3>d. Usage and Analytics Information</h3>
        <p>
          We may collect information about how you interact with the Platform,
          including features used, session activity, crash reports, performance
          information, and general usage patterns.
        </p>
        <p>
          We may use cookies, SDKs, or similar technologies on our website and
          within the Platform for analytics, security, and functionality.
        </p>
        <p>
          We use PostHog for product analytics and diagnostic logs and Sentry for
          crash reports. We send PostHog your birth year, never your full
          birthday. You can turn off analytics in the app at Settings &gt;
          Privacy &gt; Share usage data. Crash reports stay on so we can find
          and fix bugs.
        </p>

        <h3>e. Advertising Information</h3>
        <p>
          Latent may show ads from third-party ad networks. When it does, those
          networks may collect device identifiers, IP address, and how you
          interact with ads, to show ads, measure them, and prevent fraud. If you
          allow it, they may also use this information to personalize the ads you
          see. We do not show personalized ads to users under 18.
        </p>

        <h3>f. Payment Information</h3>
        <p>
          If Latent offers paid subscriptions or other purchases, payments may be
          processed by third-party payment providers. We generally do not
          directly store your full payment card information.
        </p>

        <h3>g. Waitlist and Access Texts</h3>
        <p>
          Latent is invite only. If you join the waitlist, on our website or on
          the invite code screen in the app, we collect the email address or
          phone number you give us, along with any answers you choose to
          provide.
        </p>
        <p>
          If you join the waitlist for Latent on Android on our website, we
          collect your email address and, if you choose to give it, your phone
          number and its country. We send you an email confirming that you
          joined (and once more if you sign up again a day or more later), and
          we will email you when Latent for Android launches. Every email has a
          link to unsubscribe. To stop the form being abused, we keep the
          network address each sign-up came from for one day. When you open the
          waitlist form, Cloudflare Turnstile checks that you are a person and
          not a bot; to do that, Cloudflare receives information about your
          browser and device, whether or not you go on to join.
        </p>
        <p>
          If you give us your phone number, we use it to send you a text with an
          invite when a spot opens. If you give it to us when you join the
          Android waitlist, we use it to send you one text when Latent for
          Android launches, if our text-messaging provider can send texts to
          your country. We record when you agreed to this and the wording you
          agreed to. Message and data rates may apply. Reply STOP to any text
          to stop receiving them, or HELP for help. Giving us your number is
          optional and is not needed to use Latent.
        </p>
        <p>
          We do not sell your phone number, and we do not share it, or your
          consent to receive texts, with third parties or affiliates for their
          marketing. We share it only with the text-messaging provider that
          delivers our texts. We do not send your phone number to our analytics
          or crash-reporting providers.
        </p>

        <h3>h. Your Contacts</h3>
        <p>
          Connecting your contacts is optional. If you allow it through your
          device, Latent can help you find and invite people you know.
        </p>
        <p>
          <strong>Finding friends.</strong> We send the email addresses and
          phone numbers in your contacts to our servers and compare them with
          the verified emails and phone numbers of Latent accounts. We use them
          only for that check, and we do not keep them afterward. This applies
          to everyone in your contacts, whether or not they use Latent. We do
          not send your contacts&rsquo; names or photos to our servers. The
          app may keep the result of a check on your device for up to a day, so
          it does not need to check again.
        </p>
        <p>
          <strong>Inviting friends.</strong> Where the app offers it, Latent
          reads the names, phone numbers, and whether a contact has a photo on
          your device, so you can choose someone to invite. That information
          stays on your device. An invite is a text you review and send yourself
          from your phone; Latent does not text your contacts. The app remembers
          on your device who you have invited, so you do not invite them twice.
        </p>
        <p>
          We do not sell your contacts, and we do not send them to our analytics,
          crash-reporting, or advertising partners. You can turn off contacts
          access at any time in your device settings.
        </p>
        <h3>i. Your Phone Number and Being Found by Friends</h3>
        <p>
          Adding a phone number to your account is optional. If you add one,
          Google Firebase sends you a text with a code to confirm the number is
          yours. We store the confirmed number so that friends who have it in
          their contacts can find you. It is not shown on your profile, and we
          do not send it to our analytics or crash-reporting providers. You can
          remove it at any time in the app from Edit profile.
        </p>
        <p>
          Unless you turn it off, other people on Latent may see your name,
          username, and profile photo if they have your verified email or phone
          number in their contacts, or as a suggestion if you have friends in
          common. To stop this, turn off Let people find you in the app at
          Settings &gt; Privacy. Accounts of people under 18 can be found through
          contacts only by others under 18 or by someone they already have a
          connection with on Latent.
        </p>
        <h3>j. Feedback Surveys and Dictation</h3>
        <p>
          We may ask you to answer a short survey in the app about how Latent
          works for you. Answering is optional. If you answer, we collect your
          answers, including anything you write, and keep them with your
          account. We also note when you were asked, which version of the
          survey you saw, and basic information about your use of Latent at
          that time, such as how long you have had your account and how many
          days you have saved a session. The people who build Latent read your
          answers to understand and improve the app. If you say you are open to
          a call, we may message you in Latent to arrange one.
        </p>
        <p>
          You can type your answers or tap Talk and say them. Talk uses
          Apple&rsquo;s speech recognition on your device to turn what you say
          into text. The recording is processed on your device, is not kept,
          and is never sent to us or anyone else; only the text you choose to
          keep is sent with your answer. The app asks for microphone and speech
          recognition access only when you tap Talk, and you can turn either
          off at any time in your device settings.
        </p>
        <h2>2. How We Use Your Information</h2>
        <p>We may use the information we collect to:</p>
        <ul>
          <li>Provide, operate, and maintain Latent</li>
          <li>Record and display focus sessions and productivity history</li>
          <li>Generate timelapses, productivity insights, and analytics</li>
          <li>Personalize your experience</li>
          <li>
            Help you find people you know on Latent and suggest friends, and help
            friends find you
          </li>
          <li>Maintain and improve the Platform</li>
          <li>
            Communicate with you about your account, updates, or support requests
          </li>
          <li>
            Text you an invite when a spot opens, if you joined the waitlist with
            your phone number
          </li>
          <li>
            Email you, and text you if you gave your number, when Latent for
            Android launches, if you joined the Android waitlist
          </li>
          <li>Process subscriptions and payments</li>
          <li>
            Detect, prevent, and address fraud, abuse, security issues, and
            technical problems
          </li>
          <li>Analyze Platform usage and develop new features</li>
          <li>
            Build features from combined, anonymous counts. For example, we count
            which songs are used most on posts shared with friends to make
            Latent&rsquo;s Trending and Recommended song lists. These lists show
            songs only, never who posted them, and a song appears only after at
            least 10 people have used it.
          </li>
          <li>
            Ask for your feedback through optional surveys, and contact you about
            a call if you tell us you are open to one
          </li>
          <li>Show and measure ads, and promote Latent</li>
          <li>Comply with applicable laws and legal obligations</li>
        </ul>
        <p>
          We do <strong>not</strong> use camera recordings or focus-session data
          for purposes unrelated to operating and improving Latent without
          appropriate notice or consent.
        </p>

        <h2>3. Sharing and Disclosure</h2>
        <p>We may share information in limited circumstances, including:</p>
        <ul>
          <li>
            <strong>Service providers:</strong> With vendors that help us operate
            the Platform, such as cloud hosting, analytics, authentication,
            customer support, and payment providers.
          </li>
          <li>
            <strong>With your direction:</strong> When you choose to share content
            or make information publicly visible through Platform features.
            When you share to Snapchat, we pass the photo or video you chose to
            the Snapchat app.{" "}
            <a href="https://www.snap.com/privacy/privacy-policy">
              Snap&rsquo;s Privacy Policy
            </a>
            , incorporated here by reference, explains how Snap handles it.
          </li>
          <li>
            <strong>People who know you:</strong> Your name, username, and profile
            photo, when someone has your verified email or phone number in their
            contacts or you have friends in common, unless you turn this off as
            described in Section 1(i).
          </li>
          <li>
            <strong>Invite counts:</strong> Anyone who enters your username on
            trylatent.co/challenge can see how many people joined Latent with
            your invite, and how many joined through those people at every
            level. It doesn&rsquo;t show their names. To limit abuse, we keep
            each lookup&rsquo;s network address and a record of the name entered
            for a short time.
          </li>
          <li>
            <strong>Legal requirements:</strong> When reasonably necessary to
            comply with applicable law, legal process, court orders, or
            governmental requests, including reports of child sexual exploitation
            to the National Center for Missing &amp; Exploited Children (NCMEC).
          </li>
          <li>
            <strong>Safety and security:</strong> When necessary to protect the
            rights, safety, security, or property of Latent, our users, or
            others.
          </li>
          <li>
            <strong>Corporate transactions:</strong> In connection with a merger,
            acquisition, financing, reorganization, sale of assets, or similar
            transaction.
          </li>
          <li>
            <strong>With your consent:</strong> When you otherwise authorize us to
            share your information.
          </li>
        </ul>
        <p>
          We do <strong>not sell your personal information</strong> to third
          parties.
        </p>
        <p>
          We may share limited information, such as device identifiers and app
          events like installs or sign-ups, with advertising partners to show
          ads in Latent, measure them, and promote Latent. You can turn off this
          sharing and personalized ads in the app at Settings &gt; Privacy &gt;
          Share usage data. You may still see ads that are not personalized. On
          iOS, tracking across other companies&rsquo; apps and websites also
          needs your permission through Apple&rsquo;s App Tracking Transparency
          prompt.
        </p>

        <h2>4. Camera and Timelapse Privacy</h2>
        <p>
          Latent&rsquo;s focus-session functionality may involve recording video
          or images of your environment while you work.
        </p>
        <p>
          You are responsible for ensuring that you have appropriate permission to
          record other people or private spaces that may appear in your
          recordings.
        </p>
        <p>
          We encourage you not to record sensitive information, confidential
          documents, passwords, financial information, or other private material
          in your focus sessions.
        </p>
        <p>
          Where technically and commercially applicable, we may process recordings
          to create condensed timelapses or other productivity features. Retention
          periods for recordings may vary depending on the feature and your
          account settings.
        </p>

        <h2>5. User-Generated Content</h2>
        <p>
          Content you voluntarily upload or create through Latent, including
          focus-session recordings, timelapses, activity labels, posts, and other
          content, may be stored and processed to provide Platform functionality.
        </p>
        <p>
          If you choose to make content public or share it with other users, that
          content may be visible to those users and may be copied or redistributed
          by them.
        </p>
        <p>
          You should not upload information that you do not want stored or shared
          through the Platform.
        </p>
        <p>
          If an intimate image or video of you was shared on Latent without your
          consent, you can ask us to remove it whether or not you use Latent. We
          act on valid requests within 48 hours. See{" "}
          <Link href="/takedown" className="underline hover:text-gold">
            trylatent.co/takedown
          </Link>
          .
        </p>

        <h2>6. Data Retention</h2>
        <p>
          We retain information for as long as reasonably necessary to provide the
          Platform, maintain legitimate business records, resolve disputes,
          enforce our agreements, prevent abuse, and comply with legal
          obligations.
        </p>
        <p>
          Retention periods may vary depending on the type of information and the
          purpose for which it was collected.
        </p>
        <p>
          When information is no longer reasonably necessary for these purposes, we
          may delete, anonymize, or otherwise de-identify it.
        </p>
        <p>
          When you delete a session, it moves to Recently deleted for 30 days.
          Only you can see it there, and you can restore it or delete it
          permanently. After 30 days it is permanently deleted.
        </p>
        <p>
          When you delete other content, such as a message you sent, we remove it
          from the Platform. Once any content is gone from the Platform, copies
          may remain in our backups for up to 30 days before they are erased.
        </p>
        <p>
          When you delete your account, the words and GIFs you sent in
          one-to-one chats, and other people&rsquo;s posts you shared there, can
          stay in the chat for the person you sent them to. This includes your
          chat with Latent. They are no longer linked to your account and are
          not shown with your name or profile picture. Photos, videos, and clips
          you sent in those chats, and your own posts you shared there, are
          deleted with your account.
        </p>
        <p>
          We delete all of the messages you sent in a chat instead if your
          account was on hold or reported as possibly belonging to a child
          under 13, if we had banned your account, if either of you had blocked
          the other, or if the other person had an open report against you. A
          message under an open report is also deleted from the chat; the copy
          saved with the report is kept so we can finish reviewing it.
        </p>
        <p>
          To ask us to delete messages you sent that stayed in someone
          else&rsquo;s chat, email{" "}
          <a href="mailto:support@trylatent.co">support@trylatent.co</a> and
          tell us who you sent them to and what they said.
        </p>

        <p>
          Email addresses and phone numbers from your contacts are not kept after
          we check them. A phone number you confirm stays on your account until
          you remove it or delete your account.
        </p>
        <p>
          Survey answers stay with your account until you delete your account.
        </p>
        <h2>7. Security</h2>
        <p>
          We use reasonable administrative, technical, and organizational
          safeguards designed to protect your information against unauthorized
          access, disclosure, alteration, or destruction.
        </p>
        <p>
          However, no internet-based service, storage system, or method of
          transmission is completely secure. We cannot guarantee absolute security
          of your information.
        </p>

        <h2>8. Your Rights and Choices</h2>
        <p>
          Depending on your location and applicable law, you may have rights
          regarding your personal information, including the right to:
        </p>
        <ul>
          <li>Access information we maintain about you</li>
          <li>Correct inaccurate information</li>
          <li>Request deletion of your information</li>
          <li>Request restriction of certain processing</li>
          <li>Object to certain uses of your information</li>
          <li>Withdraw consent where processing is based on consent</li>
          <li>Request a copy of certain information in a portable format</li>
          <li>Opt out of certain promotional communications</li>
          <li>
            Turn off analytics, advertising sharing, and personalized ads in the
            app at Settings &gt; Privacy &gt; Share usage data
          </li>
          <li>
            Stop people from finding you by your email, phone number, or mutual
            friends in the app at Settings &gt; Privacy &gt; Let people find you
          </li>
          <li>Remove your phone number in the app from Edit profile</li>
        </ul>
        <p>
          You may also control certain permissions, including camera, contacts,
          microphone, and speech recognition access, through your device
          settings.
        </p>
        <p>
          To exercise applicable privacy rights, contact us at{" "}
          <a href="mailto:support@trylatent.co">support@trylatent.co</a>.
        </p>
        <p>
          We may need to verify your identity before completing certain requests.
        </p>

        <h2>9. Children&rsquo;s Privacy</h2>
        <p>
          Latent is not intended for children under the age of 13, and we do not
          knowingly collect personal information from children under 13. We ask
          everyone for their birthday when they sign up. If the answer is under
          13 when you sign up, we delete the account and its data immediately.
          If an existing account enters a birthday under 13, we put it on hold:
          its posts are hidden from everyone and we email the account&rsquo;s
          address. If the date was a mistake, reply and we&rsquo;ll put it right.
          Otherwise we delete the account and its data after 30 days.
        </p>
        <p>
          If you believe that a child under 13 has provided personal information to
          us, please contact us so that we can take appropriate steps to delete
          it.
        </p>

        <h2>10. Third-Party Services</h2>
        <p>
          The Platform may integrate with or rely on third-party services,
          including analytics, authentication, cloud infrastructure, payment
          processing, and other service providers.
        </p>
        <p>The service providers we use include:</p>
        <ul>
          <li>Supabase: accounts, sessions, friends, and messages</li>
          <li>Cloudflare: storage for session videos and photos</li>
          <li>PostHog: product analytics and diagnostic logs</li>
          <li>Sentry: crash reports and app performance</li>
          <li>Apple and Google: sign-in and push notifications</li>
          <li>
            Apple: speech recognition when you use Talk in a survey, which runs on
            your device
          </li>
          <li>Google Firebase: confirming a phone number you add</li>
          <li>
            A text-messaging provider: delivering access texts to people on the
            waitlist, and the Android launch text
          </li>
          <li>An email provider: sending waitlist emails</li>
          <li>
            Cloudflare: checking that Android waitlist sign-ups come from
            people (Turnstile)
          </li>
          <li>
            Advertising partners, such as Google, Meta, AppLovin, or TikTok, if
            we show ads in Latent or run ads to promote it
          </li>
        </ul>
        <p>
          Those third parties may process information according to their own
          privacy policies and terms. We encourage you to review the privacy
          practices of third-party services you use through Latent.
        </p>

        <h2>11. International Users</h2>
        <p>
          Latent is based in the United States. When you use the Platform, your
          information is processed and stored in the United States, including by
          the service providers listed in Section 10. The data-protection laws of
          the United States may differ from the laws where you live. We protect
          your information as described in this Privacy Policy wherever it is
          processed.
        </p>

        <h2>12. Users in the European Economic Area, United Kingdom, and Switzerland</h2>
        <p>
          If you live in the European Economic Area, the United Kingdom, or
          Switzerland, the General Data Protection Regulation (GDPR) or a similar
          law gives you the rights below. Weaive, Inc. is the controller of your
          personal information.
        </p>
        <h3>a. Why we are allowed to use your information</h3>
        <ul>
          <li>
            <strong>To provide the Platform you asked for</strong> (performance of
            our contract with you): your account, focus sessions, posts, friends,
            groups, and messages.
          </li>
          <li>
            <strong>With your consent:</strong> camera, microphone, and contacts
            access, push notifications, personalized ads, and anything else we
            ask you to allow. You can withdraw consent at any time in the app or
            your device settings. This does not affect anything we did before you
            withdrew it.
          </li>
          <li>
            <strong>For our legitimate interests:</strong> keeping the Platform
            safe and secure, preventing abuse, reviewing reports, fixing bugs with
            crash reports, and understanding how the Platform is used so we can
            improve it. You can object to analytics at any time in the app at
            Settings &gt; Privacy &gt; Share usage data.
          </li>
          <li>
            <strong>To meet legal obligations:</strong> for example, responding to
            lawful requests and reporting child sexual exploitation.
          </li>
        </ul>
        <h3>b. Your rights</h3>
        <p>
          You have the rights listed in Section 8: to access, correct, delete, or
          get a copy of your information, to restrict or object to how we use it,
          and to withdraw consent. To use them, email{" "}
          <a href="mailto:support@trylatent.co">support@trylatent.co</a>. We will
          reply within one month. If a request is complex, we may need up to two
          more months, and we will tell you if so.
        </p>
        <p>
          You also have the right to complain to the data protection authority
          in the country where you live or work. We would appreciate the chance
          to address your concern first, so please contact us.
        </p>

        <h2>13. Changes to This Privacy Policy</h2>
        <p>
          We may update this Privacy Policy from time to time to reflect changes to
          our Platform, practices, or legal requirements.
        </p>
        <p>
          When we make changes, we will update the &ldquo;Effective Date&rdquo;
          above. Where required by law, we will provide additional notice.
        </p>
        <p>
          Your continued use of the Platform after an updated Privacy Policy
          becomes effective constitutes acceptance of the updated policy, to the
          extent permitted by applicable law.
        </p>

        <h2>14. Contact Us</h2>
        <p>
          If you have questions about this Privacy Policy or Latent&rsquo;s privacy
          practices, please contact us at:
        </p>
        <p>
          <strong>Email:</strong>{" "}
          <a href="mailto:support@trylatent.co">support@trylatent.co</a>
        </p>
        <p>
          <strong>Mail:</strong> Weaive, Inc. (Latent), 501 Folsom St, Floor 1,
          San Francisco, CA 94105, United States
        </p>
      </article>
    </main>
  );
}
