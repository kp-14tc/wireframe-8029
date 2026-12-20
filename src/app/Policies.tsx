import { Link, NavLink } from 'react-router'
import { useId, useState } from 'react'
import { clearTrainingData } from './storage'
import './policies.css'

export const policyTitles = {
  privacy: 'Privacy policy',
  terms: 'Terms of use',
  safety: 'Robot safety',
}

export const youtubeTerms = 'https://www.youtube.com/t/terms'
export const googlePrivacy = 'https://policies.google.com/privacy'
export const manufacturerNotice =
  'wireFrame8029 is not affiliated with, sponsored by or endorsed by REV Robotics, WestCoast Products (WCP), CTR Electronics or any other manufacturer shown.'
const contact = <a href="mailto:info@team8029.com">info@team8029.com</a>

export function TeamCredit({ inMenu = false }: { inMenu?: boolean }) {
  const horse = useId()
  return (
    <a
      className={inMenu ? 'team-sign' : 'team-credit'}
      href="https://team8029.com/"
      target="_blank"
      rel="noopener noreferrer"
      title="Visit Team 8029’s website (opens in a new tab)"
    >
      <svg viewBox="35 35 74 74" width={inMenu ? 30 : 23} aria-hidden="true">
        <defs>
          {/* The red and white strokes both have a high red channel. Hide the charcoal badge. */}
          <filter id={horse} colorInterpolationFilters="sRGB">
            <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  1.5 0 0 0 -0.25" />
          </filter>
        </defs>
        <image href="/assets/team-mark.png" width="144" height="144" filter={`url(#${horse})`} />
      </svg>
      <span>
        Steel Bronco Robotics{inMenu ? <small>FRC Team 8029</small> : ' · FRC Team 8029'}
      </span>
    </a>
  )
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <TeamCredit />
      <nav aria-label="Site policies">
        {Object.entries(policyTitles).map(([path, title]) => (
          <NavLink key={path} to={'/' + path}>
            {title}
          </NavLink>
        ))}
        {contact}
      </nav>
    </footer>
  )
}

export function TrainingDataControls() {
  const [confirming, setConfirming] = useState(false)
  const [message, setMessage] = useState('')
  return (
    <div className="training-data">
      <Link to="/privacy">Privacy policy</Link>
      {confirming ? (
        <>
          <p id="clear-description">
            This permanently deletes progress, notes, bookmarks, projects, drafts and lab records from
            this browser. Close other wireFrame8029 tabs first. Keep any exports you need. Preferences,
            offline lessons and downloaded files stay in place.
          </p>
          <div>
            <button type="button" className="btn" onClick={() => setConfirming(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn primary"
              aria-describedby="clear-description"
              onClick={() => {
                const complete = clearTrainingData()
                setConfirming(false)
                setMessage(
                  complete
                    ? 'Training data cleared from this browser.'
                    : 'Could not confirm deletion. Clear this site’s data in your browser settings.',
                )
              }}
            >
              Delete training data
            </button>
          </div>
        </>
      ) : (
        <button
          className="btn"
          type="button"
          onClick={() => {
            setMessage('')
            setConfirming(true)
          }}
        >
          Clear training data
        </button>
      )}
      {message && <p role="status">{message}</p>}
    </div>
  )
}

function Privacy() {
  return (
    <>
      <p className="policy-intro">
        You can study and simulate a robot without an account. Your projects, notes and results stay in
        this browser unless you choose to share them.
      </p>
      <h2>What this browser remembers</h2>
      <p>
        wireFrame8029 uses local storage to reopen projects, save lesson progress and practice attempts,
        keep bookmarks and notes, and remember settings. These records have no automatic expiration.
        Anyone using the same browser profile may see them. Private browsing, storage limits or clearing
        site data can remove them.
      </p>
      <p>
        Imported files are processed in the browser. The app does not upload your files, send grades to a
        school or sync your work across devices. Review exported files before sharing them. Avoid putting
        names, student IDs, passwords or other sensitive details in projects, notes or searches.
      </p>
      <h2>What travels over the network</h2>
      <p>
        When you request a page or file, the hosting provider can receive your IP address, browser
        details, time and requested URL to deliver and protect the site. Search terms and filters can
        appear in a URL, browser history, shared links and server logs. The browser may temporarily keep
        a page address in session storage to recover from a failed download.
      </p>
      <p>
        Hosting logs are separate from your browser records. The provider and its configuration determine
        how long they are kept. For copies hosted on Vercel, see the{' '}
        <a href="https://vercel.com/legal/privacy-notice">Vercel privacy notice</a>. The app itself sets
        no tracking cookies, runs no advertising scripts and does not sell personal information.
      </p>
      <h2>Page views</h2>
      <p>
        On Vercel, we use{' '}
        <a href="https://vercel.com/docs/analytics/privacy-policy">Vercel Web Analytics</a> to see which
        pages people visit. We remove query parameters and fragments from each page address before
        reporting it. Vercel may also record the time, referring site, approximate location, browser and
        device type. We do not send your saved projects, notes or scores to Analytics.
      </p>
      <h2>Videos and external links</h2>
      <p>
        Videos are optional. The app uses YouTube API Services through a{' '}
        <a href="https://support.google.com/youtube/answer/171780?hl=en">privacy-enhanced player</a>.
        Only after you agree to load it does the player connect to Google and YouTube, even before
        playback. They can receive your IP address, browser and device information, the site origin,
        video ID and playback activity. They may use cookies or similar storage and show ads.
      </p>
      <p>
        Choose Cancel to keep reading without the player. Close player removes the embed. It cannot undo
        information already sent. We do not request access to your Google account. See the{' '}
        <a href={googlePrivacy}>Google Privacy Policy</a> and{' '}
        <a href={youtubeTerms}>YouTube Terms of Service</a>. Visiting external links opens sites with
        their own privacy practices.
      </p>
      <h2>Students and shared devices</h2>
      <p>
        This resource is intended for high-school students aged 13 and older and their mentors. Children
        under 13 should not use the site or send personal information. If you believe a child shared
        information with the project, ask a parent, guardian or teacher to contact {contact} without
        repeating sensitive details.
      </p>
      <h2>Control your data</h2>
      <ul>
        <li>
          Export attempts from <Link to="/progress">My progress</Link> and projects from the wiring
          workbench. Copy any notes you want to keep separately.
        </li>
        <li>
          Use <Link to="/settings">Settings</Link> → Clear training data to erase saved work on this site
          in this browser profile.
        </li>
        <li>
          Offline training is optional. It stores app files and lessons using a service worker. To remove
          those files and preferences too, clear this site’s data in your browser settings. Delete
          exported files and browsing history separately.
        </li>
      </ul>
      <h2>Questions and requests</h2>
      <p>
        Contact the wireFrame8029 project at {contact} about access, correction, deletion or a privacy
        concern. If you email us, we receive your address and message to handle your request. Send only
        what we need to understand the issue. We cannot retrieve your local records remotely.
      </p>
      <p>We will post changes here with a revised date.</p>
    </>
  )
}

function Terms() {
  return (
    <>
      <p className="policy-intro">
        wireFrame8029 is an educational robotics workspace for high-school students aged 13 and older and
        their mentors. By using it, you agree to these terms.
      </p>
      <h2>Using the workspace</h2>
      <p>
        If you are under 18, review these terms with a parent or guardian and get their permission before
        using the site. Follow your school’s technology and shop rules. Use only files you have
        permission to use. Do not disrupt the service, try to access anyone else’s work or misrepresent a
        practice result as an official inspection.
      </p>
      <h2>Limits of the simulations</h2>
      <p>
        The models simplify wiring, electrical loads, communications and device behavior. Drawings and
        calculated values can differ from physical hardware. A passing result, checklist or export cannot
        establish that a robot is safe, legal for competition or ready to operate.
      </p>
      <p>
        Read the <Link to="/safety">robot safety guidance</Link> before working with equipment. Check the
        actual hardware revision, manufacturer instructions, current game manual and team updates with a
        qualified mentor. Season previews and test software can change.
      </p>
      <h2>Your work and third-party materials</h2>
      <p>
        You keep your rights to the work you create. Keep your own backups. Use linked documents, videos,
        software, illustrations and brand assets under their applicable licenses. Contact {contact} with
        the page URL and details of any rights concern.
      </p>
      <p>
        Using the embedded YouTube player means you agree to the{' '}
        <a href={youtubeTerms}>YouTube Terms of Service</a>. See our{' '}
        <Link to="/privacy">privacy policy</Link> and the{' '}
        <a href={googlePrivacy}>Google Privacy Policy</a> for data practices.
      </p>
      <h2>Independent educational resource</h2>
      <p>
        <i>FIRST</i>® and <i>FIRST</i>® Robotics Competition are registered trademarks of{' '}
        <a href="https://www.firstinspires.org/">
          <i>FIRST</i>® (www.firstinspires.org)
        </a>
        , which is not overseeing, involved with, or responsible for this activity, product, or service.
      </p>
      <h2 id="manufacturers">Manufacturer acknowledgments</h2>
      <p>{manufacturerNotice}</p>
      <p>
        Product names, logos and trademarks belong to their respective owners. We use them to help
        students identify the hardware represented in our training illustrations and simulations.
      </p>
      <ul>
        <li>
          <strong>REV Robotics</strong> makes the Power Distribution Hub (PDH), SPARK MAX and NEO motors.
        </li>
        <li>
          The <strong>WestCoast Products (WCP)</strong> Kraken X60 integrates the Talon FX controller
          from <strong>CTR Electronics</strong>. Other CTR Electronics devices shown include the
          CANcoder, Pigeon 2.0 and Power Distribution Panel (PDP).
        </li>
        <li>
          <strong>Swerve Drive Specialties (SDS)</strong> makes the MK5i swerve module.
        </li>
        <li>
          The controller and networking examples feature Systemcore and Limelight 3G from{' '}
          <strong>Limelight Vision</strong>, the roboRIO from <strong>NI</strong> and the VH-109 radio
          from <strong>Vivid-Hosting</strong>.
        </li>
      </ul>
      <h2>Font license</h2>
      <p>
        The site uses{' '}
        <a href="/assets/SPACE_GROTESK_LICENSE.txt">Space Grotesk under the SIL Open Font License</a>.
      </p>
      <footer className="policy-contact">For questions or concerns, contact {contact}.</footer>
    </>
  )
}

function Safety() {
  return (
    <>
      <p className="policy-intro">
        A simulator can help you spot a wiring error. It cannot tell you whether a physical robot is safe
        to energize.
      </p>
      <h2>Before touching hardware</h2>
      <p>
        Work with a qualified adult mentor. Let everyone nearby know that work is starting. Follow your
        team’s safety procedures and the{' '}
        <a href="https://www.firstinspires.org/hubfs/web/program/all/safety-manual.pdf">
          FIRST safety manual
        </a>
        , especially section 3.1 on stored energy.
      </p>
      <ul>
        <li>
          Before repairs, open the robot’s main breaker and disconnect the battery. Changing power in the
          simulator has no effect on a real robot.
        </li>
        <li>
          Have a mentor verify that compressed air and other stored energy are controlled and moving or
          raised mechanisms are secured.
        </li>
        <li>
          Stop if anything is damaged, hot, moving unexpectedly or unclear. Keep clear and alert your
          mentor immediately.
        </li>
      </ul>
      <h2>Before applying power</h2>
      <p>
        Have your mentor inspect the actual connectors, polarity, branch protection, wire sizes,
        restraints and clearances. Use the manufacturer’s drawing for the installed part and revision.
        Never rely on a simulator image, wire color or a video alone.
      </p>
      <h2>Before competition</h2>
      <p>
        Use the current{' '}
        <a href="https://www.firstinspires.org/programs/frc/game-and-season">
          game manual and team updates
        </a>
        . A practice score or exported report cannot replace event inspection. Check the{' '}
        <Link to="/reference?type=docs">reference library</Link> for supporting documents and revision
        notes.
      </p>
      <h2>Report a problem</h2>
      <p>
        If an example appears unsafe, stop using it and email {contact} with the page and hardware
        revision. For immediate danger, follow your team’s emergency plan and contact local emergency
        services. Email is for corrections only.
      </p>
    </>
  )
}

export function PolicyPage({ page }: { page: keyof typeof policyTitles }) {
  return (
    <article className="page policy-page">
      <header>
        <h1>{policyTitles[page]}</h1>
        <p>
          Updated{' '}
          {page === 'privacy' ? (
            <time dateTime="2026-12-20">December 20, 2026</time>
          ) : (
            <time dateTime="2026-12-12">December 12, 2026</time>
          )}
        </p>
      </header>
      <div>{page === 'privacy' ? <Privacy /> : page === 'terms' ? <Terms /> : <Safety />}</div>
    </article>
  )
}
