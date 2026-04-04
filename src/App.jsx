import { useState, useEffect, useCallback } from 'react'
import { supabase } from './lib/supabase.js'

// ─── Design Tokens ──────────────────────────────────────
const F = {
  serif: "'Instrument Serif', Georgia, serif",
  sans: "'DM Sans', sans-serif",
  bg: "#FDF9F3", card: "#FFFCF8", border: "#EDE3D5",
  dark: "#2D2017", mid: "#6B5D4F", muted: "#9E8E7E", light: "#B5A898",
  accent: "#C4A882", accentBg: "#FAF3E8",
  warmBg: "linear-gradient(135deg, #F4E8D8 0%, #EDD5BC 100%)",
  green: "#7BA05B", red: "#C47A6A",
}

const QUESTIONNAIRE_QS = [
  { key: "friday", q: "Ideal Friday night?", options: [
    { value: "cooking", label: "Cooking at home", emoji: "🍳" },
    { value: "going-out", label: "Out with friends", emoji: "🍸" },
    { value: "solo", label: "Solo recharge", emoji: "🛋️" },
  ]},
  { key: "argue", q: "During a disagreement, you…", options: [
    { value: "talk-it-out", label: "Talk it through now", emoji: "💬" },
    { value: "space-first", label: "Need space first", emoji: "🚶" },
    { value: "write-it", label: "Write it out", emoji: "📝" },
  ]},
  { key: "love", q: "How you feel most loved?", options: [
    { value: "quality-time", label: "Quality time", emoji: "⏰" },
    { value: "acts-of-service", label: "Acts of service", emoji: "🫶" },
    { value: "physical-touch", label: "Physical touch", emoji: "🤗" },
    { value: "words", label: "Words of affirmation", emoji: "💌" },
  ]},
  { key: "energy", q: "Social battery?", options: [
    { value: "extrovert", label: "Extrovert", emoji: "⚡" },
    { value: "introvert-lean", label: "Introvert-leaning", emoji: "🌙" },
    { value: "ambivert", label: "Depends on the day", emoji: "🔄" },
  ]},
  { key: "ambition", q: "What drives you?", options: [
    { value: "career", label: "Career ambition", emoji: "📈" },
    { value: "creative", label: "Creative pursuit", emoji: "🎨" },
    { value: "balance", label: "Work-life balance", emoji: "⚖️" },
  ]},
  { key: "travel", q: "Travel style?", options: [
    { value: "adventure", label: "Adventure & outdoors", emoji: "🏔️" },
    { value: "cultural", label: "Culture & history", emoji: "🏛️" },
    { value: "foodie", label: "Food-focused", emoji: "🍜" },
    { value: "luxury", label: "Luxury & relaxation", emoji: "🏖️" },
  ]},
  { key: "social", q: "Ideal group size?", options: [
    { value: "one-on-one", label: "Just us two", emoji: "👫" },
    { value: "small-group", label: "Small group (3–6)", emoji: "🪑" },
    { value: "big-group", label: "The more the merrier", emoji: "🎉" },
  ]},
  { key: "morning", q: "Morning person?", options: [
    { value: "early-bird", label: "Early bird", emoji: "🌅" },
    { value: "night-owl", label: "Night owl", emoji: "🦉" },
    { value: "flexible", label: "Flexible", emoji: "😴" },
  ]},
]

const EMOJI_OPTIONS = ["👩","👩‍🦰","👩‍🦱","👩‍🦳","🧑","🧑‍🦰","🧑‍🦱","🧑‍🦳","👨","👨‍🦰","👨‍🦱","👨‍🦳","🧔","👱","👱‍♀️","🧕"]

// ─── Helpers ────────────────────────────────────────────

function calcCompat(myQ, theirQ) {
  if (!myQ || !theirQ) return null
  const keys = Object.keys(myQ)
  if (keys.length < 4) return null
  let match = 0, total = 0, details = []
  for (const k of keys) {
    if (!theirQ[k]) continue
    const m = myQ[k] === theirQ[k]
    if (m) match++
    total++
    const q = QUESTIONNAIRE_QS.find(qq => qq.key === k)
    if (q) details.push({ key: k, question: q.q, mine: myQ[k], theirs: theirQ[k], match: m })
  }
  if (total === 0) return null
  return { pct: Math.round((match / total) * 100), matches: match, total, details }
}

function CompatRing({ pct, size = 48, sw = 3.5 }) {
  const r = (size - sw) / 2, c = 2 * Math.PI * r, o = c - (pct / 100) * c
  const color = pct >= 75 ? F.green : pct >= 50 ? F.accent : F.red
  return (
    <div style={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#EDE7DF" strokeWidth={sw} />
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={sw}
          strokeDasharray={c} strokeDashoffset={o} strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 0.8s cubic-bezier(.4,0,.2,1)" }} />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontFamily: F.sans, fontSize: size > 50 ? 14 : 11, fontWeight: 700, color }}>{pct}%</span>
      </div>
    </div>
  )
}

function Btn({ children, onClick, disabled, full, ghost, small, style: extraStyle }) {
  return (
    <button onClick={onClick} disabled={disabled} style={{
      fontFamily: F.sans, fontSize: small ? 12 : 14, fontWeight: 600,
      background: ghost ? "none" : disabled ? "#D8D0C6" : F.dark,
      color: ghost ? F.mid : disabled ? "#A89E92" : "#FFF9F1",
      border: ghost ? `1.5px solid ${F.border}` : "none",
      borderRadius: 14, padding: small ? "8px 16px" : "15px 0",
      cursor: disabled ? "default" : "pointer",
      width: full ? "100%" : "auto",
      transition: "all 0.2s ease", ...extraStyle,
    }}>{children}</button>
  )
}

function Back({ onClick, label = "Back" }) {
  return <button onClick={onClick} style={{ background: "none", border: "none", fontFamily: F.sans, fontSize: 13, color: F.muted, cursor: "pointer", padding: 0, marginBottom: 20 }}>← {label}</button>
}

function Label({ children }) {
  return <p style={{ fontFamily: F.sans, fontSize: 10, fontWeight: 600, color: F.muted, letterSpacing: "0.08em", textTransform: "uppercase", margin: "0 0 10px" }}>{children}</p>
}

function Tag({ label }) {
  return <span style={{ fontFamily: F.sans, fontSize: 10, fontWeight: 500, background: "#F0E9DF", color: F.mid, padding: "3px 10px", borderRadius: 20 }}>{label}</span>
}

function Input({ label, value, onChange, placeholder, type = "text", textarea }) {
  const shared = {
    width: "100%", borderRadius: 14, border: `1.5px solid ${F.border}`, padding: "14px 16px",
    fontFamily: F.sans, fontSize: 14, color: F.dark, background: "white",
    outline: "none", boxSizing: "border-box",
  }
  return (
    <div style={{ marginBottom: 16 }}>
      {label && <p style={{ fontFamily: F.sans, fontSize: 12, fontWeight: 600, color: F.mid, marginBottom: 6 }}>{label}</p>}
      {textarea
        ? <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={3} style={{ ...shared, resize: "vertical", lineHeight: 1.6 }} />
        : <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} style={shared} />
      }
    </div>
  )
}

// ─── AUTH SCREEN ─────────────────────────────────────────

function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState("login")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [inviteCode, setInviteCode] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const handleSubmit = async () => {
    setError("")
    setLoading(true)
    try {
      if (mode === "signup") {
        // Verify invite code
        const { data: invite, error: invErr } = await supabase
          .from("invites").select("*").eq("invite_code", inviteCode.trim()).is("used_by", null).single()
        if (invErr || !invite) { setError("Invalid or used invite code"); setLoading(false); return }

        const { data, error: signErr } = await supabase.auth.signUp({ email, password })
        if (signErr) throw signErr

        // Mark invite as used
        if (data.user) {
          await supabase.from("invites").update({ used_by: data.user.id, used_at: new Date().toISOString() }).eq("id", invite.id)
          await supabase.from("profiles").update({ invited_by: invite.inviter_id }).eq("id", data.user.id)
          // Auto-friend the inviter
          await supabase.from("friendships").insert({ user_id: invite.inviter_id, friend_id: data.user.id, status: "accepted" })
          // Generate 3 invites for new user
          await supabase.rpc("generate_invites_for_user", { user_id: data.user.id })
        }
      } else {
        const { error: logErr } = await supabase.auth.signInWithPassword({ email, password })
        if (logErr) throw logErr
      }
    } catch (err) {
      setError(err.message)
    }
    setLoading(false)
  }

  return (
    <div style={{ maxWidth: 420, margin: "0 auto", minHeight: "100vh", background: F.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "40px 24px" }}>
      <div style={{ width: 48, height: 48, borderRadius: 14, background: `linear-gradient(135deg, ${F.accent}, #A08660)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, color: "#FFF", marginBottom: 20 }}>✦</div>
      <h1 style={{ fontFamily: F.serif, fontSize: 32, color: F.dark, marginBottom: 8 }}>Vouch</h1>
      <p style={{ fontFamily: F.sans, fontSize: 14, color: F.muted, marginBottom: 36 }}>
        {mode === "login" ? "Welcome back" : "Join with an invite"}
      </p>

      <div style={{ width: "100%", maxWidth: 340 }}>
        {mode === "signup" && (
          <Input label="Invite code" value={inviteCode} onChange={setInviteCode} placeholder="Paste your 8-character code" />
        )}
        <Input label="Email" value={email} onChange={setEmail} placeholder="you@email.com" type="email" />
        <Input label="Password" value={password} onChange={setPassword} placeholder={mode === "signup" ? "Create a password" : "Your password"} type="password" />

        {error && <p style={{ fontFamily: F.sans, fontSize: 12, color: F.red, marginBottom: 12 }}>{error}</p>}

        <Btn full onClick={handleSubmit} disabled={loading}>
          {loading ? "..." : mode === "login" ? "Log in" : "Create account"}
        </Btn>

        <p style={{ fontFamily: F.sans, fontSize: 13, color: F.muted, textAlign: "center", marginTop: 20 }}>
          {mode === "login" ? "Don't have an account? " : "Already have an account? "}
          <span onClick={() => { setMode(mode === "login" ? "signup" : "login"); setError("") }} style={{ color: F.accent, fontWeight: 600, cursor: "pointer" }}>
            {mode === "login" ? "Sign up" : "Log in"}
          </span>
        </p>
      </div>
    </div>
  )
}

// ─── ONBOARDING SCREEN ───────────────────────────────────

function OnboardingScreen({ profile, onComplete }) {
  const [step, setStep] = useState(0)
  const [name, setName] = useState(profile.name || "")
  const [bio, setBio] = useState(profile.bio || "")
  const [age, setAge] = useState(profile.age?.toString() || "")
  const [emoji, setEmoji] = useState(profile.photo_emoji || "👤")
  const [neighborhood, setNeighborhood] = useState(profile.neighborhood || "")
  const [tags, setTags] = useState(profile.tags || [])
  const [saving, setSaving] = useState(false)

  const tagOptions = ["Creative","Ambitious","Funny","Adventurous","Calm","Empathetic","Driven","Foodie","Outdoorsy","Bookworm","Dog person","Cat person","Night owl","Early bird","Homebody","Social butterfly"]

  const toggleTag = (t) => setTags(prev => prev.includes(t) ? prev.filter(x => x !== t) : prev.length < 4 ? [...prev, t] : prev)

  const handleSave = async () => {
    setSaving(true)
    await supabase.from("profiles").update({
      name, bio, age: parseInt(age) || null, photo_emoji: emoji,
      neighborhood, tags,
    }).eq("id", profile.id)
    setSaving(false)
    onComplete()
  }

  const steps = [
    // Step 0: Name + emoji
    <div key={0}>
      <p style={{ fontFamily: F.serif, fontSize: 26, color: F.dark, margin: "0 0 8px" }}>Let's set up your profile</p>
      <p style={{ fontFamily: F.sans, fontSize: 13, color: F.muted, margin: "0 0 28px" }}>This is what your friends and matches will see.</p>
      <p style={{ fontFamily: F.sans, fontSize: 12, fontWeight: 600, color: F.mid, marginBottom: 10 }}>Pick your avatar</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 24 }}>
        {EMOJI_OPTIONS.map(e => (
          <div key={e} onClick={() => setEmoji(e)} style={{
            width: 44, height: 44, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 24, cursor: "pointer", border: emoji === e ? `2px solid ${F.accent}` : `1px solid ${F.border}`,
            background: emoji === e ? F.accentBg : F.card,
          }}>{e}</div>
        ))}
      </div>
      <Input label="Your name" value={name} onChange={setName} placeholder="First name" />
      <Input label="Age" value={age} onChange={setAge} placeholder="25" />
    </div>,

    // Step 1: Bio + details
    <div key={1}>
      <p style={{ fontFamily: F.serif, fontSize: 26, color: F.dark, margin: "0 0 8px" }}>Tell people about you</p>
      <p style={{ fontFamily: F.sans, fontSize: 13, color: F.muted, margin: "0 0 28px" }}>Keep it real — your friends will see this too.</p>
      <Input label="Bio" value={bio} onChange={setBio} placeholder="What should someone know about you?" textarea />
      <Input label="Neighborhood" value={neighborhood} onChange={setNeighborhood} placeholder="e.g. Williamsburg, UWS" />
    </div>,

    // Step 2: Tags
    <div key={2}>
      <p style={{ fontFamily: F.serif, fontSize: 26, color: F.dark, margin: "0 0 8px" }}>Pick up to 4 tags</p>
      <p style={{ fontFamily: F.sans, fontSize: 13, color: F.muted, margin: "0 0 28px" }}>What describes you best?</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {tagOptions.map(t => (
          <div key={t} onClick={() => toggleTag(t)} style={{
            padding: "10px 18px", borderRadius: 20, cursor: "pointer", fontFamily: F.sans, fontSize: 13,
            fontWeight: tags.includes(t) ? 600 : 400,
            background: tags.includes(t) ? F.accentBg : F.card,
            border: tags.includes(t) ? `2px solid ${F.accent}` : `1px solid ${F.border}`,
            color: tags.includes(t) ? F.dark : F.mid,
            transition: "all 0.15s ease",
          }}>{t}</div>
        ))}
      </div>
    </div>,
  ]

  return (
    <div style={{ maxWidth: 420, margin: "0 auto", minHeight: "100vh", background: F.bg, padding: "32px 24px" }}>
      {/* Progress */}
      <div style={{ display: "flex", gap: 4, marginBottom: 32 }}>
        {steps.map((_, i) => (
          <div key={i} style={{ flex: 1, height: 3, borderRadius: 2, background: i <= step ? F.accent : "#E8E0D6", transition: "background 0.3s" }} />
        ))}
      </div>

      {steps[step]}

      <div style={{ display: "flex", gap: 12, marginTop: 32 }}>
        {step > 0 && <Btn ghost onClick={() => setStep(s => s - 1)} style={{ flex: 1, padding: "14px 0" }}>Back</Btn>}
        {step < steps.length - 1
          ? <Btn full onClick={() => setStep(s => s + 1)} disabled={step === 0 && !name.trim()}>Next</Btn>
          : <Btn full onClick={handleSave} disabled={saving || tags.length === 0}>{saving ? "Saving..." : "Finish setup"}</Btn>
        }
      </div>
    </div>
  )
}

// ─── HOME SCREEN ─────────────────────────────────────────

function HomeScreen({ profile, friends, recsGiven, onNavigate, inviteCodes }) {
  const matchReady = recsGiven >= 2
  const needHelp = friends.filter(f => !f.already_recommended)
  const availableCodes = inviteCodes.filter(c => !c.used_by)
  const usedCodes = inviteCodes.filter(c => c.used_by)

  return (
    <div style={{ padding: "32px 24px" }}>
      <p style={{ fontFamily: F.serif, fontSize: 28, color: F.dark, margin: 0, lineHeight: 1.2 }}>Your week</p>
      <p style={{ fontFamily: F.sans, fontSize: 13, color: F.muted, marginTop: 6 }}>Match drops Sunday at 7pm</p>

      {/* Match card */}
      <div onClick={() => matchReady && onNavigate("match")} style={{
        marginTop: 28, background: matchReady ? F.warmBg : "linear-gradient(135deg, #F7F3EE 0%, #EDE7DF 100%)",
        borderRadius: 20, padding: "28px 24px",
        border: matchReady ? "1px solid #D4B896" : "1px solid #E8E0D6",
        cursor: matchReady ? "pointer" : "default", position: "relative", overflow: "hidden",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 52, height: 52, borderRadius: 16, display: "flex", alignItems: "center", justifyContent: "center", background: matchReady ? "#D4B896" : "#E8E0D6", fontSize: 24 }}>
            {matchReady ? "💌" : "🔒"}
          </div>
          <div>
            <p style={{ fontFamily: F.serif, fontSize: 20, color: F.dark, margin: 0 }}>{matchReady ? "Your match is ready" : "Match locked"}</p>
            <p style={{ fontFamily: F.sans, fontSize: 12, color: matchReady ? "#8B7355" : F.light, margin: "3px 0 0" }}>
              {matchReady ? "Tap to reveal" : `Help ${Math.max(0, 2 - recsGiven)} more friend${2 - recsGiven !== 1 ? "s" : ""} to unlock`}
            </p>
          </div>
        </div>
        {!matchReady && (
          <div style={{ marginTop: 16, height: 4, borderRadius: 2, background: "#DDD5CB" }}>
            <div style={{ height: "100%", borderRadius: 2, background: F.accent, width: `${(recsGiven / 2) * 100}%`, transition: "width 0.6s ease" }} />
          </div>
        )}
      </div>

      {/* Friends */}
      <div style={{ marginTop: 32 }}>
        <p style={{ fontFamily: F.serif, fontSize: 20, color: F.dark, margin: "0 0 4px" }}>Friends waiting on you</p>
        <p style={{ fontFamily: F.sans, fontSize: 12, color: F.muted, margin: "0 0 16px" }}>Recommend someone to unlock your match</p>
      </div>

      {friends.length === 0 && (
        <div style={{ background: F.card, border: `1px solid ${F.border}`, borderRadius: 16, padding: "24px 20px", textAlign: "center" }}>
          <p style={{ fontFamily: F.sans, fontSize: 13, color: F.muted }}>No friends yet. Share an invite code to get started!</p>
          {availableCodes.length > 0 && (
            <p style={{ fontFamily: F.sans, fontSize: 18, fontWeight: 700, color: F.dark, marginTop: 8, letterSpacing: "0.1em" }}>{availableCodes[0].invite_code}</p>
          )}
        </div>
      )}

      {friends.map(f => (
        <div key={f.friend_id} style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "16px 18px", borderRadius: 16,
          background: !f.already_recommended ? F.card : "#F7F3EE",
          border: !f.already_recommended ? `1px solid ${F.border}` : "1px solid #EEEAE4",
          marginBottom: 10,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 28 }}>{f.friend_photo}</span>
            <div>
              <p style={{ fontFamily: F.sans, fontWeight: 600, fontSize: 14, color: F.dark, margin: 0 }}>{f.friend_name}</p>
              <p style={{ fontFamily: F.sans, fontSize: 11, color: F.muted, margin: "2px 0 0" }}>
                {f.already_recommended ? "You recommended someone ✓" : "Needs a recommendation"}
              </p>
            </div>
          </div>
          {!f.already_recommended && (
            <Btn small onClick={() => onNavigate("recommend", f)}>Recommend</Btn>
          )}
        </div>
      ))}

      {/* Invite codes */}
      <div style={{ marginTop: 28, background: F.card, border: `1px solid ${F.border}`, borderRadius: 16, padding: "20px" }}>
        <Label>Your invite codes</Label>
        <p style={{ fontFamily: F.sans, fontSize: 11, color: F.muted, margin: "0 0 14px" }}>Share with close friends to grow your circle</p>
        {availableCodes.length === 0 && inviteCodes.length === 0 && (
          <p style={{ fontFamily: F.sans, fontSize: 13, color: F.muted, textAlign: "center" }}>No invite codes yet</p>
        )}
        {inviteCodes.map((code, i) => (
          <div key={i} style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "12px 16px", borderRadius: 12, marginBottom: 6,
            background: code.used_by ? "#F7F3EE" : F.accentBg,
            border: code.used_by ? "1px solid #EEEAE4" : `1px solid ${F.accent}`,
          }}>
            <span style={{
              fontFamily: F.sans, fontSize: 16, fontWeight: 700, color: code.used_by ? F.light : F.dark,
              letterSpacing: "0.1em", textDecoration: code.used_by ? "line-through" : "none",
            }}>{code.invite_code}</span>
            <span style={{ fontFamily: F.sans, fontSize: 11, fontWeight: 500, color: code.used_by ? F.light : F.green }}>
              {code.used_by ? "Used" : "Available"}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── RECOMMEND SCREEN ────────────────────────────────────

function RecommendScreen({ forFriend, circlePeople, onBack, onSubmit }) {
  const [selected, setSelected] = useState(null)
  const [note, setNote] = useState("")
  const [step, setStep] = useState("pick")
  const [submitting, setSubmitting] = useState(false)

  if (step === "note") {
    const person = circlePeople.find(p => p.id === selected)
    return (
      <div style={{ padding: "32px 24px" }}>
        <Back onClick={() => setStep("pick")} />
        <p style={{ fontFamily: F.serif, fontSize: 24, color: F.dark, margin: "0 0 4px" }}>Why {person?.name} for {forFriend.friend_name}?</p>
        <p style={{ fontFamily: F.sans, fontSize: 12, color: F.muted, margin: "0 0 24px" }}>
          Your note is shown with the recommendation. Be real — this is what makes it work.
        </p>
        <Input label="Your vouch" value={note} onChange={setNote} placeholder={`How do you know them? Why this friend specifically?`} textarea />
        <Btn full onClick={async () => {
          setSubmitting(true)
          await onSubmit(forFriend.friend_id, selected, note)
          setSubmitting(false)
        }} disabled={!note.trim() || submitting}>
          {submitting ? "Sending..." : `Send to ${forFriend.friend_name}`}
        </Btn>
      </div>
    )
  }

  return (
    <div style={{ padding: "32px 24px" }}>
      <Back onClick={onBack} />
      <p style={{ fontFamily: F.serif, fontSize: 24, color: F.dark, margin: "0 0 4px" }}>Pick someone for {forFriend.friend_name} {forFriend.friend_photo}</p>
      <p style={{ fontFamily: F.sans, fontSize: 12, color: F.muted, margin: "0 0 24px" }}>People in your circle. Tap to select.</p>

      {circlePeople.length === 0 && (
        <div style={{ background: F.card, border: `1px solid ${F.border}`, borderRadius: 16, padding: "24px 20px", textAlign: "center" }}>
          <p style={{ fontFamily: F.sans, fontSize: 13, color: F.muted }}>No one in your circle to recommend yet. Invite more friends!</p>
        </div>
      )}

      {circlePeople.map(person => (
        <div key={person.id} onClick={() => setSelected(person.id)} style={{
          padding: "18px 20px", borderRadius: 18, marginBottom: 10, cursor: "pointer",
          background: selected === person.id ? F.accentBg : F.card,
          border: selected === person.id ? `2px solid ${F.accent}` : `1px solid ${F.border}`,
          transition: "all 0.2s ease",
        }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
            <span style={{ fontSize: 32, lineHeight: 1 }}>{person.photo_emoji}</span>
            <div style={{ flex: 1 }}>
              <p style={{ fontFamily: F.sans, fontWeight: 600, fontSize: 15, color: F.dark, margin: 0 }}>{person.name}{person.age ? `, ${person.age}` : ''}</p>
              <p style={{ fontFamily: F.sans, fontSize: 12, color: F.mid, margin: "4px 0 8px", lineHeight: 1.5 }}>{person.bio || "No bio yet"}</p>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {(person.tags || []).map(t => <Tag key={t} label={t} />)}
              </div>
            </div>
            {selected === person.id && (
              <div style={{ width: 24, height: 24, borderRadius: 12, background: F.accent, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 4 }}>
                <span style={{ color: "#FFF", fontSize: 13 }}>✓</span>
              </div>
            )}
          </div>
        </div>
      ))}

      {selected && <Btn full onClick={() => setStep("note")} style={{ marginTop: 18 }}>Next: Add your vouch →</Btn>}
    </div>
  )
}

// ─── CIRCLE SCREEN ───────────────────────────────────────

function CircleScreen({ profile, circlePeople, onNavigate }) {
  const myQ = profile.questionnaire || {}
  const hasQ = Object.keys(myQ).length >= 4

  return (
    <div style={{ padding: "32px 24px" }}>
      <p style={{ fontFamily: F.serif, fontSize: 28, color: F.dark, margin: 0 }}>Your circle</p>
      <p style={{ fontFamily: F.sans, fontSize: 13, color: F.muted, marginTop: 6 }}>
        {hasQ ? `${circlePeople.length} people in your network` : "Fill out preferences to see compatibility"}
      </p>

      {/* Questionnaire CTA */}
      <div onClick={() => onNavigate("questionnaire")} style={{
        marginTop: 20, cursor: "pointer",
        background: Object.keys(myQ).length === QUESTIONNAIRE_QS.length
          ? "linear-gradient(135deg, #E8F0E0 0%, #DDE8D2 100%)"
          : "linear-gradient(135deg, #FFF5E6 0%, #FAECD4 100%)",
        borderRadius: 16, padding: "18px 20px",
        border: Object.keys(myQ).length === QUESTIONNAIRE_QS.length ? "1px solid #C5D4B8" : "1px solid #E8D9BC",
        display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 22 }}>{Object.keys(myQ).length === QUESTIONNAIRE_QS.length ? "✅" : "📋"}</span>
          <div>
            <p style={{ fontFamily: F.sans, fontWeight: 600, fontSize: 13, color: F.dark, margin: 0 }}>
              {Object.keys(myQ).length === QUESTIONNAIRE_QS.length ? "Preferences complete" : "Your preferences"}
            </p>
            <p style={{ fontFamily: F.sans, fontSize: 11, color: F.muted, margin: "2px 0 0" }}>
              {Object.keys(myQ).length === QUESTIONNAIRE_QS.length ? "Tap to update" : `${Object.keys(myQ).length}/${QUESTIONNAIRE_QS.length} answered`}
            </p>
          </div>
        </div>
        <span style={{ color: F.muted }}>→</span>
      </div>

      {/* Interests CTA */}
      <div
        onClick={() => onNavigate("interests")}
        style={{
          marginTop: 10, cursor: "pointer",
          background: Object.keys(profile.interests || {}).length === INTEREST_CATEGORIES.length
            ? "linear-gradient(135deg, #EDE5FF 0%, #E0D5F5 100%)"
            : "linear-gradient(135deg, #F5F0FF 0%, #EDE5FF 100%)",
          borderRadius: 16, padding: "18px 20px",
          border: Object.keys(profile.interests || {}).length === INTEREST_CATEGORIES.length ? "1px solid #C5B8E0" : "1px solid #DDD5F0",
          display: "flex", alignItems: "center", justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 22 }}>{Object.keys(profile.interests || {}).length === INTEREST_CATEGORIES.length ? "🎯" : "✨"}</span>
          <div>
            <p style={{ fontFamily: F.sans, fontWeight: 600, fontSize: 13, color: F.dark, margin: 0 }}>
              {Object.keys(profile.interests || {}).length === INTEREST_CATEGORIES.length ? "Interests complete" : "Your interests"}
            </p>
            <p style={{ fontFamily: F.sans, fontSize: 11, color: F.muted, margin: "2px 0 0" }}>
              {Object.keys(profile.interests || {}).length === INTEREST_CATEGORIES.length
                ? "Music, food, hobbies & more — tap to update"
                : "Tell us what you're into for better matches"}
            </p>
          </div>
        </div>
        <span style={{ color: F.muted }}>→</span>
      </div>

      <div style={{ marginTop: 28 }}><Label>People your friends know</Label></div>

      {circlePeople.length === 0 && (
        <div style={{ background: F.card, border: `1px solid ${F.border}`, borderRadius: 16, padding: "24px 20px", textAlign: "center" }}>
          <p style={{ fontFamily: F.sans, fontSize: 13, color: F.muted }}>Your circle grows as friends join and connect. Share your invite code!</p>
        </div>
      )}

      {circlePeople.map(person => {
        const compat = hasQ ? calcCompat(myQ, person.questionnaire) : null
        return (
          <div key={person.id} onClick={() => onNavigate("profile", person)} style={{
            cursor: "pointer", background: F.card, border: `1px solid ${F.border}`,
            borderRadius: 18, padding: "18px 20px", marginBottom: 10,
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <span style={{ fontSize: 36, lineHeight: 1 }}>{person.photo_emoji}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontFamily: F.sans, fontWeight: 600, fontSize: 15, color: F.dark, margin: 0 }}>
                  {person.name}{person.age ? `, ${person.age}` : ''}
                </p>
                <p style={{ fontFamily: F.sans, fontSize: 12, color: F.mid, margin: "4px 0 0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {person.bio || "No bio yet"}
                </p>
              </div>
              {compat && <CompatRing pct={compat.pct} />}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ─── PROFILE SCREEN ──────────────────────────────────────

function ProfileScreen({ person, profile, vouches, onBack }) {
  const [tab, setTab] = useState("friends")
  const myQ = profile.questionnaire || {}
  const compat = Object.keys(myQ).length >= 4 ? calcCompat(myQ, person.questionnaire) : null

  return (
    <div style={{ padding: "32px 24px" }}>
      <Back onClick={onBack} label="Circle" />

      {/* Hero */}
      <div style={{ background: "linear-gradient(160deg, #FAF3E8 0%, #F0E5D5 100%)", borderRadius: 24, padding: "28px 24px", border: "1px solid #E8DDD0", textAlign: "center" }}>
        <span style={{ fontSize: 56, display: "block", marginBottom: 12 }}>{person.photo_emoji}</span>
        <p style={{ fontFamily: F.serif, fontSize: 26, color: F.dark, margin: "0 0 2px" }}>{person.name}{person.age ? `, ${person.age}` : ''}</p>
        <p style={{ fontFamily: F.sans, fontSize: 13, color: F.mid, margin: "6px 0 14px", lineHeight: 1.5 }}>{person.bio}</p>
        <div style={{ display: "flex", justifyContent: "center", gap: 6, flexWrap: "wrap" }}>
          {(person.tags || []).map(t => <Tag key={t} label={t} />)}
        </div>
        {(person.neighborhood || person.height) && (
          <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 14, fontSize: 12, fontFamily: F.sans, color: "#8B7D6B", flexWrap: "wrap" }}>
            {person.height && <span style={{ background: "rgba(255,255,255,0.5)", padding: "3px 10px", borderRadius: 8 }}>{person.height}</span>}
            {person.neighborhood && <span style={{ background: "rgba(255,255,255,0.5)", padding: "3px 10px", borderRadius: 8 }}>{person.neighborhood}</span>}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", marginTop: 24, background: "#F0E9DF", borderRadius: 12, padding: 3 }}>
        {[{ key: "friends", label: "Vouches", icon: "👥" }, { key: "compat", label: "Compatibility", icon: "✨" }, { key: "interests", label: "Interests", icon: "🎯" }].map(t => (
          <button key={t.key} onClick={() => setTab(t.key)} style={{
            flex: 1, padding: "10px 0", borderRadius: 10, border: "none", cursor: "pointer",
            background: tab === t.key ? "#FFFCF8" : "transparent",
            fontFamily: F.sans, fontSize: 11, fontWeight: 600,
            color: tab === t.key ? F.dark : F.muted, transition: "all 0.2s ease",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 4,
          }}><span style={{ fontSize: 12 }}>{t.icon}</span> {t.label}</button>
        ))}
      </div>

      {tab === "friends" && (
        <div style={{ marginTop: 20 }}>
          <Label>What friends say about {person.name}</Label>
          {vouches.length === 0 && (
            <div style={{ background: "#F7F3EE", borderRadius: 16, padding: "24px 20px", textAlign: "center" }}>
              <p style={{ fontFamily: F.sans, fontSize: 13, color: F.muted }}>No vouches yet.</p>
            </div>
          )}
          {vouches.map((v, i) => (
            <div key={i} style={{ background: F.card, border: `1px solid ${F.border}`, borderRadius: 16, padding: "16px 18px", marginBottom: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                <span style={{ fontSize: 18 }}>{v.recommender_photo}</span>
                <span style={{ fontFamily: F.sans, fontWeight: 600, fontSize: 13, color: F.dark }}>{v.recommender_name}</span>
              </div>
              <p style={{ fontFamily: F.sans, fontSize: 13, color: "#5C4F3D", margin: 0, lineHeight: 1.6, fontStyle: "italic" }}>"{v.vouch_note}"</p>
            </div>
          ))}
        </div>
      )}

      {tab === "compat" && (
        <div style={{ marginTop: 20 }}>
          {!compat ? (
            <div style={{ background: "#FFF5E6", border: "1px solid #E8D9BC", borderRadius: 16, padding: "24px 20px", textAlign: "center" }}>
              <span style={{ fontSize: 28, display: "block", marginBottom: 8 }}>📋</span>
              <p style={{ fontFamily: F.sans, fontWeight: 600, fontSize: 14, color: F.dark, margin: "0 0 4px" }}>Answer more questions first</p>
              <p style={{ fontFamily: F.sans, fontSize: 12, color: F.muted, margin: 0 }}>Fill out at least 4 preferences</p>
            </div>
          ) : (
            <>
              <div style={{ background: F.card, border: `1px solid ${F.border}`, borderRadius: 20, padding: "24px 20px", display: "flex", alignItems: "center", gap: 20, marginBottom: 16 }}>
                <CompatRing pct={compat.pct} size={72} sw={5} />
                <div>
                  <p style={{ fontFamily: F.serif, fontSize: 22, color: F.dark, margin: "0 0 2px" }}>
                    {compat.pct >= 75 ? "Strong match" : compat.pct >= 50 ? "Some overlap" : "Different vibes"}
                  </p>
                  <p style={{ fontFamily: F.sans, fontSize: 12, color: F.muted, margin: 0 }}>{compat.matches} of {compat.total} align</p>
                </div>
              </div>
              <Label>Breakdown</Label>
              {compat.details.map(d => {
                const q = QUESTIONNAIRE_QS.find(qq => qq.key === d.key)
                const mine = q?.options.find(o => o.value === d.mine)
                const theirs = q?.options.find(o => o.value === d.theirs)
                return (
                  <div key={d.key} style={{
                    background: d.match ? "#F4F8F0" : F.card,
                    border: `1px solid ${d.match ? "#D4E2C8" : F.border}`,
                    borderRadius: 14, padding: "14px 16px", marginBottom: 8,
                  }}>
                    <p style={{ fontFamily: F.sans, fontSize: 11, fontWeight: 600, color: F.muted, margin: "0 0 8px" }}>{d.question}</p>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11 }}>
                      <span style={{ color: F.light }}>You</span>
                      <span style={{ fontFamily: F.sans, fontWeight: 600, color: F.dark, background: d.match ? "#DDE8D2" : "#F0E9DF", padding: "3px 8px", borderRadius: 8 }}>
                        {mine?.emoji} {mine?.label}
                      </span>
                      <span style={{ fontSize: 13, flexShrink: 0 }}>{d.match ? "🤝" : "↔️"}</span>
                      <span style={{ fontFamily: F.sans, fontWeight: 600, color: F.dark, background: d.match ? "#DDE8D2" : "#F0E9DF", padding: "3px 8px", borderRadius: 8 }}>
                        {theirs?.emoji} {theirs?.label}
                      </span>
                      <span style={{ color: F.light }}>{person.name}</span>
                    </div>
                  </div>
                )
              })}
            </>
          )}
        </div>
      )}

      {tab === "interests" && (
        <div style={{ marginTop: 20 }}>
          <InterestOverlap myInterests={profile.interests} theirInterests={person.interests} theirName={person.name} />
          {(!profile.interests || Object.keys(profile.interests).length === 0) && (
            <div style={{ background: "#F5F0FF", border: "1px solid #DDD5F0", borderRadius: 16, padding: "24px 20px", textAlign: "center" }}>
              <span style={{ fontSize: 28, display: "block", marginBottom: 8 }}>✨</span>
              <p style={{ fontFamily: F.sans, fontWeight: 600, fontSize: 14, color: F.dark, margin: "0 0 4px" }}>Fill out your interests first</p>
              <p style={{ fontFamily: F.sans, fontSize: 12, color: F.muted, margin: 0 }}>Go to Circle → Your interests to see overlap</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── QUESTIONNAIRE SCREEN ────────────────────────────────

function QuestionnaireScreen({ profile, onBack, onSave }) {
  const [idx, setIdx] = useState(0)
  const [answers, setAnswers] = useState(profile.questionnaire || {})
  const [done, setDone] = useState(false)
  const q = QUESTIONNAIRE_QS[idx]

  const pick = (val) => {
    const updated = { ...answers, [q.key]: val }
    setAnswers(updated)
    setTimeout(() => {
      if (idx < QUESTIONNAIRE_QS.length - 1) setIdx(i => i + 1)
      else { onSave(updated); setDone(true) }
    }, 300)
  }

  if (done) return (
    <div style={{ padding: "32px 24px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 420 }}>
      <div style={{ width: 100, height: 100, borderRadius: "50%", background: "linear-gradient(135deg, #E8F0E0, #D4E2C8)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 44, marginBottom: 20 }}>✨</div>
      <p style={{ fontFamily: F.serif, fontSize: 24, color: F.dark, margin: "0 0 6px", textAlign: "center" }}>Preferences saved</p>
      <p style={{ fontFamily: F.sans, fontSize: 13, color: F.muted, textAlign: "center", maxWidth: 280, margin: "0 0 28px" }}>Compatibility scores are now live across your circle.</p>
      <Btn onClick={onBack} style={{ padding: "14px 40px" }}>Back to circle</Btn>
    </div>
  )

  return (
    <div style={{ padding: "32px 24px" }}>
      <Back onClick={onBack} label="Circle" />
      <div style={{ display: "flex", gap: 3, marginBottom: 28 }}>
        {QUESTIONNAIRE_QS.map((_, i) => (
          <div key={i} style={{ flex: 1, height: 3, borderRadius: 2, background: i < idx ? F.green : i === idx ? F.accent : "#E8E0D6" }} />
        ))}
      </div>
      <p style={{ fontFamily: F.sans, fontSize: 11, color: F.muted, margin: "0 0 8px" }}>{idx + 1} of {QUESTIONNAIRE_QS.length}</p>
      <p style={{ fontFamily: F.serif, fontSize: 26, color: F.dark, margin: "0 0 24px", lineHeight: 1.3 }}>{q.q}</p>
      {q.options.map(opt => {
        const sel = answers[q.key] === opt.value
        return (
          <div key={opt.value} onClick={() => pick(opt.value)} style={{
            display: "flex", alignItems: "center", gap: 14, padding: "18px 20px", borderRadius: 16,
            marginBottom: 10, cursor: "pointer",
            background: sel ? F.accentBg : F.card, border: sel ? `2px solid ${F.accent}` : `1px solid ${F.border}`,
          }}>
            <span style={{ fontSize: 22 }}>{opt.emoji}</span>
            <span style={{ fontFamily: F.sans, fontSize: 14, fontWeight: sel ? 600 : 400, color: F.dark }}>{opt.label}</span>
          </div>
        )
      })}
      {idx > 0 && <button onClick={() => setIdx(i => i - 1)} style={{ background: "none", border: "none", fontFamily: F.sans, fontSize: 13, color: F.muted, cursor: "pointer", marginTop: 14 }}>← Previous</button>}
    </div>
  )
}

// ─── INTERESTS DATA ──────────────────────────────────────

const INTEREST_CATEGORIES = [
  { key: "music", title: "Music you vibe with", emoji: "🎵", multi: true, options: [
    { value: "rnb", label: "R&B / Soul", emoji: "💜" },
    { value: "hiphop", label: "Hip-Hop / Rap", emoji: "🎤" },
    { value: "pop", label: "Pop", emoji: "🎶" },
    { value: "indie", label: "Indie / Alt", emoji: "🎸" },
    { value: "electronic", label: "Electronic / House", emoji: "🎧" },
    { value: "jazz", label: "Jazz", emoji: "🎷" },
    { value: "country", label: "Country", emoji: "🤠" },
    { value: "latin", label: "Latin / Reggaeton", emoji: "💃" },
    { value: "kpop", label: "K-Pop", emoji: "🇰🇷" },
    { value: "classical", label: "Classical", emoji: "🎻" },
  ]},
  { key: "food", title: "Cuisines you love", emoji: "🍽️", multi: true, options: [
    { value: "japanese", label: "Japanese", emoji: "🍣" },
    { value: "italian", label: "Italian", emoji: "🍝" },
    { value: "mexican", label: "Mexican", emoji: "🌮" },
    { value: "thai", label: "Thai", emoji: "🍜" },
    { value: "korean", label: "Korean", emoji: "🥘" },
    { value: "indian", label: "Indian", emoji: "🍛" },
    { value: "mediterranean", label: "Mediterranean", emoji: "🫒" },
    { value: "chinese", label: "Chinese", emoji: "🥟" },
    { value: "french", label: "French", emoji: "🥐" },
    { value: "american", label: "American / BBQ", emoji: "🍔" },
  ]},
  { key: "hobbies", title: "How you spend free time", emoji: "🏃", multi: true, options: [
    { value: "fitness", label: "Gym / Fitness", emoji: "💪" },
    { value: "cooking", label: "Cooking", emoji: "👨‍🍳" },
    { value: "reading", label: "Reading", emoji: "📚" },
    { value: "hiking", label: "Hiking / Nature", emoji: "🥾" },
    { value: "gaming", label: "Gaming", emoji: "🎮" },
    { value: "art", label: "Art / Design", emoji: "🎨" },
    { value: "music-play", label: "Playing music", emoji: "🎹" },
    { value: "sports", label: "Team sports", emoji: "⚽" },
    { value: "travel", label: "Traveling", emoji: "✈️" },
    { value: "yoga", label: "Yoga / Meditation", emoji: "🧘" },
    { value: "photography", label: "Photography", emoji: "📸" },
    { value: "dancing", label: "Dancing", emoji: "💃" },
  ]},
  { key: "shows", title: "What you're watching", emoji: "📺", multi: true, options: [
    { value: "reality", label: "Reality TV", emoji: "🌹" },
    { value: "comedy", label: "Comedy", emoji: "😂" },
    { value: "drama", label: "Drama", emoji: "🎭" },
    { value: "thriller", label: "Thriller / Crime", emoji: "🔍" },
    { value: "scifi", label: "Sci-Fi", emoji: "🚀" },
    { value: "documentary", label: "Documentaries", emoji: "🎥" },
    { value: "anime", label: "Anime", emoji: "⭐" },
    { value: "romance", label: "Romance", emoji: "💕" },
    { value: "horror", label: "Horror", emoji: "👻" },
    { value: "sports-tv", label: "Sports", emoji: "🏀" },
  ]},
  { key: "dateIdeas", title: "Your ideal date looks like", emoji: "💫", multi: true, options: [
    { value: "dinner", label: "Trying a new restaurant", emoji: "🍷" },
    { value: "museum", label: "Museum / Gallery", emoji: "🖼️" },
    { value: "concert", label: "Live music / Concert", emoji: "🎵" },
    { value: "outdoors", label: "Park / Outdoor activity", emoji: "🌳" },
    { value: "coffee", label: "Coffee shop hangs", emoji: "☕" },
    { value: "cooking-date", label: "Cooking together", emoji: "🥘" },
    { value: "movie", label: "Movie night", emoji: "🎬" },
    { value: "market", label: "Farmers market / Flea", emoji: "🛍️" },
    { value: "active", label: "Something active", emoji: "🚴" },
    { value: "bar", label: "Cocktail bar", emoji: "🍸" },
  ]},
  { key: "values", title: "What matters most to you", emoji: "💎", multi: true, options: [
    { value: "family", label: "Family closeness", emoji: "👨‍👩‍👧" },
    { value: "ambition", label: "Career ambition", emoji: "🚀" },
    { value: "humor", label: "Sense of humor", emoji: "😄" },
    { value: "honesty", label: "Radical honesty", emoji: "💬" },
    { value: "adventure", label: "Spontaneity", emoji: "🎲" },
    { value: "stability", label: "Stability", emoji: "🏠" },
    { value: "growth", label: "Personal growth", emoji: "🌱" },
    { value: "creativity", label: "Creativity", emoji: "✨" },
    { value: "kindness", label: "Kindness first", emoji: "🤲" },
    { value: "independence", label: "Independence", emoji: "🦅" },
  ]},
]

// ─── INTERESTS SCREEN ────────────────────────────────────

function InterestsScreen({ profile, onBack, onSave }) {
  const [catIdx, setCatIdx] = useState(0)
  const [picks, setPicks] = useState(profile.interests || {})
  const [done, setDone] = useState(false)
  const cat = INTEREST_CATEGORIES[catIdx]

  const toggle = (value) => {
    setPicks(prev => {
      const current = prev[cat.key] || []
      const updated = current.includes(value)
        ? current.filter(v => v !== value)
        : current.length < 5 ? [...current, value] : current
      return { ...prev, [cat.key]: updated }
    })
  }

  const next = () => {
    if (catIdx < INTEREST_CATEGORIES.length - 1) setCatIdx(i => i + 1)
    else { onSave(picks); setDone(true) }
  }

  const currentPicks = picks[cat?.key] || []

  if (done) return (
    <div style={{ padding: "32px 24px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 420 }}>
      <div style={{ width: 100, height: 100, borderRadius: "50%", background: "linear-gradient(135deg, #F0E5FF, #E0D5F5)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 44, marginBottom: 20 }}>🎯</div>
      <p style={{ fontFamily: F.serif, fontSize: 24, color: F.dark, margin: "0 0 6px", textAlign: "center" }}>Interests saved!</p>
      <p style={{ fontFamily: F.sans, fontSize: 13, color: F.muted, textAlign: "center", maxWidth: 280, margin: "0 0 28px", lineHeight: 1.5 }}>
        We'll now match you with people who share your taste — not just what your friends think.
      </p>
      <Btn onClick={onBack} style={{ padding: "14px 40px" }}>Back to circle</Btn>
    </div>
  )

  return (
    <div style={{ padding: "32px 24px" }}>
      <Back onClick={onBack} label="Circle" />

      {/* Progress */}
      <div style={{ display: "flex", gap: 3, marginBottom: 28 }}>
        {INTEREST_CATEGORIES.map((_, i) => (
          <div key={i} style={{ flex: 1, height: 3, borderRadius: 2, background: i < catIdx ? F.green : i === catIdx ? "#9B7ED8" : "#E8E0D6", transition: "background 0.3s" }} />
        ))}
      </div>

      <p style={{ fontFamily: F.sans, fontSize: 11, color: F.muted, margin: "0 0 4px" }}>{catIdx + 1} of {INTEREST_CATEGORIES.length}</p>
      <p style={{ fontFamily: F.serif, fontSize: 26, color: F.dark, margin: "0 0 6px", lineHeight: 1.3 }}>
        {cat.emoji} {cat.title}
      </p>
      <p style={{ fontFamily: F.sans, fontSize: 12, color: F.muted, margin: "0 0 20px" }}>
        Pick up to 5 — {currentPicks.length}/5 selected
      </p>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {cat.options.map(opt => {
          const sel = currentPicks.includes(opt.value)
          return (
            <div key={opt.value} onClick={() => toggle(opt.value)} style={{
              display: "flex", alignItems: "center", gap: 8,
              padding: "12px 16px", borderRadius: 14, cursor: "pointer",
              background: sel ? "#F3EDFF" : F.card,
              border: sel ? "2px solid #9B7ED8" : `1px solid ${F.border}`,
              transition: "all 0.15s ease",
            }}>
              <span style={{ fontSize: 18 }}>{opt.emoji}</span>
              <span style={{ fontFamily: F.sans, fontSize: 13, fontWeight: sel ? 600 : 400, color: sel ? "#5B3E96" : F.dark }}>
                {opt.label}
              </span>
            </div>
          )
        })}
      </div>

      <div style={{ display: "flex", gap: 12, marginTop: 28 }}>
        {catIdx > 0 && (
          <button onClick={() => setCatIdx(i => i - 1)} style={{ background: "none", border: `1.5px solid ${F.border}`, borderRadius: 14, padding: "14px 0", flex: 1, fontFamily: F.sans, fontSize: 14, fontWeight: 500, color: F.mid, cursor: "pointer" }}>
            Back
          </button>
        )}
        <Btn full onClick={next} disabled={currentPicks.length === 0}>
          {catIdx === INTEREST_CATEGORIES.length - 1 ? "Save interests" : `Next →`}
        </Btn>
      </div>
    </div>
  )
}

// ─── INTERESTS OVERLAP DISPLAY ───────────────────────────

function InterestOverlap({ myInterests, theirInterests, theirName }) {
  if (!myInterests || !theirInterests || Object.keys(myInterests).length === 0 || Object.keys(theirInterests).length === 0) return null

  const overlaps = []
  let totalShared = 0, totalCategories = 0

  for (const cat of INTEREST_CATEGORIES) {
    const mine = myInterests[cat.key] || []
    const theirs = theirInterests[cat.key] || []
    if (mine.length === 0 || theirs.length === 0) continue
    totalCategories++
    const shared = mine.filter(v => theirs.includes(v))
    if (shared.length > 0) {
      totalShared++
      overlaps.push({
        category: cat.title,
        emoji: cat.emoji,
        shared: shared.map(v => {
          const opt = cat.options.find(o => o.value === v)
          return opt ? { label: opt.label, emoji: opt.emoji } : { label: v, emoji: "" }
        })
      })
    }
  }

  if (totalCategories === 0) return null
  const pct = Math.round((totalShared / totalCategories) * 100)

  return (
    <div style={{ marginTop: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
        <div style={{ width: 40, height: 40, borderRadius: 12, background: "#F3EDFF", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🎯</div>
        <div>
          <p style={{ fontFamily: F.sans, fontWeight: 600, fontSize: 14, color: F.dark, margin: 0 }}>
            {pct}% interest overlap
          </p>
          <p style={{ fontFamily: F.sans, fontSize: 11, color: F.muted, margin: "1px 0 0" }}>
            {totalShared} of {totalCategories} categories match
          </p>
        </div>
      </div>

      {overlaps.map((o, i) => (
        <div key={i} style={{ background: "#FAFAFF", border: "1px solid #E8E2F5", borderRadius: 12, padding: "12px 14px", marginBottom: 8 }}>
          <p style={{ fontFamily: F.sans, fontSize: 11, fontWeight: 600, color: "#8B7BB5", margin: "0 0 8px" }}>
            {o.emoji} {o.category}
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {o.shared.map((s, j) => (
              <span key={j} style={{ fontFamily: F.sans, fontSize: 11, fontWeight: 500, background: "#EDE5FF", color: "#5B3E96", padding: "4px 10px", borderRadius: 10, display: "flex", alignItems: "center", gap: 4 }}>
                {s.emoji} {s.label}
              </span>
            ))}
          </div>
        </div>
      ))}

      {overlaps.length === 0 && (
        <p style={{ fontFamily: F.sans, fontSize: 12, color: F.muted, fontStyle: "italic" }}>
          Different tastes — but opposites attract sometimes!
        </p>
      )}
    </div>
  )
}

// ─── MATCH SCREEN ────────────────────────────────────────

function MatchScreen({ profile, matchData, onBack, onRespond }) {
  const [revealed, setRevealed] = useState(false)
  const [showFull, setShowFull] = useState(false)

  useEffect(() => {
    if (revealed) { const t = setTimeout(() => setShowFull(true), 600); return () => clearTimeout(t) }
  }, [revealed])

  // No match this week
  if (!matchData) return (
    <div style={{ padding: "32px 24px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 500 }}>
      <div style={{ width: 120, height: 120, borderRadius: "50%", background: "#F0E9DF", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 48, marginBottom: 20 }}>⏳</div>
      <p style={{ fontFamily: F.serif, fontSize: 24, color: F.dark, margin: "0 0 8px", textAlign: "center" }}>No match yet this week</p>
      <p style={{ fontFamily: F.sans, fontSize: 13, color: F.muted, textAlign: "center", maxWidth: 280, lineHeight: 1.5 }}>
        Keep recommending for friends to unlock yours. Matches drop Sunday at 7pm.
      </p>
      <Btn onClick={onBack} style={{ marginTop: 28, padding: "14px 32px" }}>Back to home</Btn>
    </div>
  )

  const match = matchData
  const compat = calcCompat(profile.questionnaire, match.matched_questionnaire)
  const vouches = match.vouches || []

  // Not yet revealed
  if (!revealed && match.match_status === 'pending') return (
    <div style={{ padding: "32px 24px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 500 }}>
      <div style={{ width: 160, height: 160, borderRadius: "50%", background: F.warmBg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 64, boxShadow: "0 20px 60px rgba(180,155,120,0.25)", cursor: "pointer" }} onClick={() => { setRevealed(true); onRespond(match.match_id, 'revealed') }}>💌</div>
      <p style={{ fontFamily: F.serif, fontSize: 26, color: F.dark, margin: "28px 0 6px", textAlign: "center" }}>Your match is here</p>
      <p style={{ fontFamily: F.sans, fontSize: 13, color: F.muted, textAlign: "center", maxWidth: 260, lineHeight: 1.5 }}>
        {vouches.length > 0 ? `${vouches.length} friend${vouches.length > 1 ? 's' : ''} recommended this person for you` : 'Your friends picked someone for you this week'}
      </p>
      <Btn onClick={() => { setRevealed(true); onRespond(match.match_id, 'revealed') }} style={{ marginTop: 32, padding: "14px 40px" }}>Reveal match</Btn>
    </div>
  )

  // Already revealed or just now revealed
  if (!revealed) setRevealed(true)

  return (
    <div style={{ padding: "32px 24px" }}>
      <Back onClick={onBack} label="Home" />

      {/* Profile card */}
      <div style={{ background: "linear-gradient(160deg, #FAF3E8 0%, #F0E5D5 100%)", borderRadius: 24, padding: "32px 24px", border: "1px solid #E8DDD0", textAlign: "center", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: -40, left: -40, width: 140, height: 140, borderRadius: "50%", background: "radial-gradient(circle, rgba(212,184,150,0.3) 0%, transparent 70%)" }} />
        <span style={{ fontSize: 64, display: "block", marginBottom: 16 }}>{match.matched_photo}</span>
        <p style={{ fontFamily: F.serif, fontSize: 28, color: F.dark, margin: "0 0 2px" }}>{match.matched_name}{match.matched_age ? `, ${match.matched_age}` : ''}</p>
        <p style={{ fontFamily: F.sans, fontSize: 13, color: F.mid, margin: "8px auto 16px", lineHeight: 1.5, maxWidth: 280 }}>{match.matched_bio}</p>
        <div style={{ display: "flex", justifyContent: "center", gap: 6, flexWrap: "wrap" }}>
          {(match.matched_tags || []).map(t => <span key={t} style={{ fontFamily: F.sans, fontSize: 11, fontWeight: 500, background: "rgba(196,168,130,0.25)", color: "#5C4F3D", padding: "4px 12px", borderRadius: 20 }}>{t}</span>)}
        </div>
        {match.matched_neighborhood && (
          <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 14, fontSize: 12, fontFamily: F.sans, color: "#8B7D6B" }}>
            <span style={{ background: "rgba(255,255,255,0.5)", padding: "3px 10px", borderRadius: 8 }}>{match.matched_neighborhood}</span>
          </div>
        )}
        {compat && (
          <div style={{ marginTop: 16, display: "flex", justifyContent: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, background: "rgba(255,255,255,0.5)", padding: "6px 14px", borderRadius: 10 }}>
              <CompatRing pct={compat.pct} size={32} sw={2.5} />
              <span style={{ fontFamily: F.sans, fontSize: 12, fontWeight: 600, color: F.mid }}>{compat.pct}% compatible</span>
            </div>
          </div>
        )}
      </div>

      {/* Vouches */}
      {(showFull || match.match_status !== 'pending') && vouches.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <Label>Why your friends chose them</Label>
          {vouches.map((v, i) => (
            <div key={i} style={{ background: F.card, border: `1px solid ${F.border}`, borderRadius: 16, padding: "16px 18px", marginBottom: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                <span style={{ fontSize: 16 }}>{v.recommender_photo}</span>
                <span style={{ fontFamily: F.sans, fontWeight: 600, fontSize: 13, color: F.dark }}>{v.recommender_name}'s vouch</span>
              </div>
              <p style={{ fontFamily: F.sans, fontSize: 13, color: "#5C4F3D", margin: 0, lineHeight: 1.6, fontStyle: "italic" }}>"{v.vouch_note}"</p>
            </div>
          ))}
        </div>
      )}

      {/* Actions */}
      {(showFull || match.match_status !== 'pending') && (
        <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
          {match.match_status !== 'passed' && match.match_status !== 'interested' ? (
            <>
              <button onClick={() => onRespond(match.match_id, 'passed')} style={{
                flex: 1, padding: "14px 0", borderRadius: 14, border: "1px solid #E0D6CA",
                background: F.card, color: F.mid, fontFamily: F.sans, fontSize: 13, fontWeight: 600, cursor: "pointer",
              }}>Not for me</button>
              <button onClick={() => onRespond(match.match_id, 'interested')} style={{
                flex: 2, padding: "14px 0", borderRadius: 14, border: "none",
                background: F.dark, color: "#FFF9F1", fontFamily: F.sans, fontSize: 13, fontWeight: 600, cursor: "pointer",
              }}>I'm interested 💬</button>
            </>
          ) : (
            <div style={{ width: "100%", textAlign: "center", padding: "14px 0", borderRadius: 14, background: match.match_status === 'interested' ? "#E8F0E0" : "#F7F3EE", border: `1px solid ${match.match_status === 'interested' ? "#C5D4B8" : F.border}` }}>
              <span style={{ fontFamily: F.sans, fontSize: 13, fontWeight: 600, color: match.match_status === 'interested' ? F.green : F.muted }}>
                {match.match_status === 'interested' ? "You're interested! ✨ We'll notify them." : "You passed on this one."}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── MAIN APP ────────────────────────────────────────────

export default function App() {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [screen, setScreen] = useState("home")
  const [friends, setFriends] = useState([])
  const [circlePeople, setCirclePeople] = useState([])
  const [recsGiven, setRecsGiven] = useState(0)
  const [selectedFriend, setSelectedFriend] = useState(null)
  const [selectedPerson, setSelectedPerson] = useState(null)
  const [personVouches, setPersonVouches] = useState([])
  const [weeklyMatch, setWeeklyMatch] = useState(null)
  const [inviteCodes, setInviteCodes] = useState([])

  // Auth listener
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })
    return () => subscription.unsubscribe()
  }, [])

  // Load profile
  useEffect(() => {
    if (!session?.user) { setProfile(null); return }
    const load = async () => {
      const { data } = await supabase.from("profiles").select("*").eq("id", session.user.id).single()
      setProfile(data)
    }
    load()
  }, [session])

  // Load friends and circle
  const refreshData = useCallback(async () => {
    if (!session?.user) return

    // Friends needing recs
    const { data: friendsData } = await supabase.rpc("friends_needing_recs", { uid: session.user.id })
    setFriends(friendsData || [])

    // Recs given this week
    const { data: recsCount } = await supabase.rpc("recs_given_this_week", { uid: session.user.id })
    setRecsGiven(recsCount || 0)

    // Circle: all profiles except self
    const { data: allProfiles } = await supabase.from("profiles").select("*").neq("id", session.user.id).not("name", "eq", "")
    setCirclePeople(allProfiles || [])

    // Weekly match
    const { data: matchData } = await supabase.rpc("get_weekly_match", { uid: session.user.id })
    setWeeklyMatch(matchData && matchData.length > 0 ? matchData[0] : null)

    // Invite codes
    const { data: codes } = await supabase.from("invites").select("invite_code, used_by").eq("inviter_id", session.user.id)
    setInviteCodes(codes || [])
  }, [session])

  useEffect(() => { refreshData() }, [refreshData])

  // Navigation
  const navigate = async (s, data) => {
    if (s === "recommend") { setSelectedFriend(data); setScreen("recommend") }
    else if (s === "profile") {
      setSelectedPerson(data)
      // Load vouches for this person
      const { data: recs } = await supabase
        .from("recommendations")
        .select("vouch_note, recommender_id")
        .eq("recommended_user_id", data.id)
      const vouches = []
      for (const r of (recs || [])) {
        const { data: recommender } = await supabase.from("profiles").select("name, photo_emoji").eq("id", r.recommender_id).single()
        if (recommender) vouches.push({ ...r, recommender_name: recommender.name, recommender_photo: recommender.photo_emoji })
      }
      setPersonVouches(vouches)
      setScreen("profile")
    }
    else setScreen(s)
  }

  const handleRec = async (forUserId, recommendedUserId, note) => {
    await supabase.from("recommendations").insert({
      recommender_id: session.user.id,
      for_user_id: forUserId,
      recommended_user_id: recommendedUserId,
      vouch_note: note,
    })
    await refreshData()
    setScreen("home")
  }

  const handleSaveQ = async (answers) => {
    await supabase.from("profiles").update({ questionnaire: answers }).eq("id", session.user.id)
    setProfile(prev => ({ ...prev, questionnaire: answers }))
  }

  const handleSaveInterests = async (interests) => {
    await supabase.from("profiles").update({ interests }).eq("id", session.user.id)
    setProfile(prev => ({ ...prev, interests }))
  }

  const handleMatchRespond = async (matchId, status) => {
    const updates = { status }
    if (status === 'revealed') updates.revealed_at = new Date().toISOString()
    await supabase.from("matches").update(updates).eq("id", matchId)
    setWeeklyMatch(prev => prev ? { ...prev, match_status: status } : null)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setProfile(null)
    setScreen("home")
  }

  if (loading) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: F.bg }}>
      <div style={{ width: 48, height: 48, borderRadius: 14, background: `linear-gradient(135deg, ${F.accent}, #A08660)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, color: "#FFF" }}>✦</div>
    </div>
  )

  if (!session) return <AuthScreen />

  if (profile && !profile.name) return <OnboardingScreen profile={profile} onComplete={async () => {
    const { data } = await supabase.from("profiles").select("*").eq("id", session.user.id).single()
    setProfile(data)
    await refreshData()
  }} />

  if (!profile) return null

  const activeTab = ["circle", "profile", "questionnaire", "interests"].includes(screen) ? "circle" : screen === "match" ? "match" : "home"

  return (
    <div style={{ maxWidth: 420, margin: "0 auto", minHeight: "100vh", background: F.bg, position: "relative", fontFamily: F.sans }}>
      {/* Header */}
      <div style={{ padding: "20px 24px 16px", borderBottom: "1px solid #EDE7DF", display: "flex", alignItems: "center", justifyContent: "space-between", background: "rgba(253,249,243,0.9)", backdropFilter: "blur(10px)", position: "sticky", top: 0, zIndex: 50 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 32, height: 32, borderRadius: 10, background: `linear-gradient(135deg, ${F.accent}, #A08660)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, color: "#FFF" }}>✦</div>
          <span style={{ fontFamily: F.serif, fontSize: 20, color: F.dark }}>Vouch</span>
        </div>
        <div onClick={handleLogout} style={{ width: 34, height: 34, borderRadius: 12, background: "#F0E9DF", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, cursor: "pointer" }}>
          {profile.photo_emoji}
        </div>
      </div>

      {screen === "home" && <HomeScreen profile={profile} friends={friends} recsGiven={recsGiven} onNavigate={navigate} inviteCodes={inviteCodes} />}
      {screen === "recommend" && selectedFriend && <RecommendScreen forFriend={selectedFriend} circlePeople={circlePeople} onBack={() => setScreen("home")} onSubmit={handleRec} />}
      {screen === "match" && <MatchScreen profile={profile} matchData={weeklyMatch} onBack={() => setScreen("home")} onRespond={handleMatchRespond} />}
      {screen === "circle" && <CircleScreen profile={profile} circlePeople={circlePeople} onNavigate={navigate} />}
      {screen === "profile" && selectedPerson && <ProfileScreen person={selectedPerson} profile={profile} vouches={personVouches} onBack={() => setScreen("circle")} />}
      {screen === "questionnaire" && <QuestionnaireScreen profile={profile} onBack={() => setScreen("circle")} onSave={handleSaveQ} />}
      {screen === "interests" && <InterestsScreen profile={profile} onBack={() => setScreen("circle")} onSave={handleSaveInterests} />}

      {/* Bottom Nav */}
      <div style={{ position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)", maxWidth: 420, width: "100%", padding: "12px 24px 28px", background: "rgba(253,249,243,0.95)", backdropFilter: "blur(10px)", borderTop: "1px solid #EDE7DF", display: "flex", justifyContent: "space-around" }}>
        {[
          { icon: "🏠", label: "Home", target: "home" },
          { icon: "💌", label: "Match", target: "match" },
          { icon: "👥", label: "Circle", target: "circle" },
        ].map(tab => (
          <button key={tab.label} onClick={() => setScreen(tab.target)} style={{
            background: "none", border: "none", cursor: "pointer",
            display: "flex", flexDirection: "column", alignItems: "center", gap: 2,
            opacity: activeTab === tab.target ? 1 : 0.4,
          }}>
            <span style={{ fontSize: 20 }}>{tab.icon}</span>
            <span style={{ fontFamily: F.sans, fontSize: 10, color: F.mid, fontWeight: 500 }}>{tab.label}</span>
          </button>
        ))}
      </div>
      <div style={{ height: 80 }} />
    </div>
  )
}
