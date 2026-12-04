import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Archive, ArrowDownToLine, ArrowUpRight, Check, ChevronDown,
  CircleHelp, Clock3, FilePlus2, FileText, LayoutDashboard, LogOut, MapPin,
  Package, Plus, Search, ShieldCheck, Sparkles, Store, Trash2,
  Truck, Upload, UserRound, Users, X
} from 'lucide-react'
import { LOCAL_PASSWORD, LOCAL_USERNAME } from './config'
import initialClients from './data/clients.json'

const STORAGE = {
  clients: 'hikari.clients.v1',
  invoices: 'hikari.invoices.v1',
  nextNumber: 'hikari.next-number.v1',
  login: 'hikari.session.v1',
}

const PRODUCTS = [
  { id: 'sushi', name: 'Riz à sushi', price: 10000 },
  { id: 'basmati', name: 'Riz basmati', price: 8000 },
  { id: 'philippin', name: 'Riz philippin', price: 8000 },
]

const today = () => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}
const getStored = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback }
}
const formatAr = (value) => `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(Number(value) || 0)} Ar`
const formatDate = (value) => {
  if (!value) return '—'
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' }).format(date)
}
const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`
const makeInvoice = (number) => ({
  id: newId(), number, date: today(), customerName: '', address: '', nif: '', stat: '',
  fulfillment: 'delivery', deliveryPlace: '', deliveryFee: 3000, payment: 'Instantané',
  items: [{ id: newId(), productId: 'sushi', quantity: 1 }],
})

function App() {
  const [username, setUsername] = useState(() => localStorage.getItem(STORAGE.login) || '')
  const [loginName, setLoginName] = useState('')
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [clients, setClients] = useState(() => getStored(STORAGE.clients, initialClients))
  const [invoices, setInvoices] = useState(() => getStored(STORAGE.invoices, []))
  const [counter, setCounter] = useState(() => Number(localStorage.getItem(STORAGE.nextNumber) || 30))
  const [invoice, setInvoice] = useState(() => makeInvoice(`VH-${new Date().getFullYear()}-${String(Number(localStorage.getItem(STORAGE.nextNumber) || 30)).padStart(4, '0')}`))
  const [saved, setSaved] = useState(false)
  const [activePage, setActivePage] = useState('invoice')
  const [clientSearch, setClientSearch] = useState('')
  const [toast, setToast] = useState('')
  const restoreInput = useRef(null)
  const previewRef = useRef(null)

  const productTotal = useMemo(() => invoice.items.reduce((sum, row) => {
    const product = PRODUCTS.find((item) => item.id === row.productId)
    return sum + (product?.price || 0) * Math.max(0, Number(row.quantity) || 0)
  }, 0), [invoice.items])
  const deliveryTotal = invoice.fulfillment === 'delivery' ? Math.max(0, Number(invoice.deliveryFee) || 0) : 0
  const grandTotal = productTotal + deliveryTotal
  const invoiceCount = invoices.length
  const numberFor = (value) => `VH-${new Date(`${value}T00:00:00`).getFullYear()}-${String(counter).padStart(4, '0')}`

  useEffect(() => { localStorage.setItem(STORAGE.clients, JSON.stringify(clients)) }, [clients])
  useEffect(() => { localStorage.setItem(STORAGE.invoices, JSON.stringify(invoices)) }, [invoices])
  useEffect(() => { localStorage.setItem(STORAGE.nextNumber, String(counter)) }, [counter])
  useEffect(() => {
    if (!toast) return undefined
    const timeout = window.setTimeout(() => setToast(''), 3000)
    return () => window.clearTimeout(timeout)
  }, [toast])

  const updateInvoice = (key, value) => {
    setInvoice((current) => ({ ...current, [key]: value }))
    setSaved(false)
  }
  const updateItem = (id, key, value) => {
    setInvoice((current) => ({ ...current, items: current.items.map((item) => item.id === id ? { ...item, [key]: value } : item) }))
    setSaved(false)
  }
  const addItem = () => {
    setInvoice((current) => ({ ...current, items: [...current.items, { id: newId(), productId: 'basmati', quantity: 1 }] }))
    setSaved(false)
  }
  const removeItem = (id) => {
    if (invoice.items.length === 1) return
    setInvoice((current) => ({ ...current, items: current.items.filter((item) => item.id !== id) }))
    setSaved(false)
  }

  const chooseClient = (id) => {
    const client = clients.find((item) => item.id === id)
    if (!client) {
      updateInvoice('customerName', '')
      updateInvoice('address', '')
      updateInvoice('nif', '')
      updateInvoice('stat', '')
      return
    }
    setInvoice((current) => ({ ...current, customerName: client.name, address: client.address || '', nif: client.nif || '', stat: client.stat || '' }))
    setSaved(false)
  }

  const persistCurrent = () => {
    if (!invoice.customerName.trim()) {
      setToast('Saisissez le nom du client pour continuer.')
      return null
    }
    const cleanClient = {
      id: clients.find((client) => client.name.trim().toLocaleLowerCase() === invoice.customerName.trim().toLocaleLowerCase())?.id || newId(),
      name: invoice.customerName.trim(), address: invoice.address.trim(), nif: invoice.nif.trim(), stat: invoice.stat.trim(),
      updatedAt: new Date().toISOString(),
    }
    setClients((current) => [cleanClient, ...current.filter((client) => client.id !== cleanClient.id)])
    const entry = { ...invoice, customerName: cleanClient.name, total: grandTotal, savedAt: new Date().toISOString() }
    setInvoices((current) => [entry, ...current.filter((item) => item.number !== invoice.number)])
    if (!invoices.some((item) => item.number === invoice.number)) {
      const next = counter + 1
      setCounter(next)
    }
    setSaved(true)
    return entry
  }

  const startNewInvoice = () => {
    setInvoice(makeInvoice(numberFor(today())))
    setSaved(false)
    setActivePage('invoice')
  }

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), clients, invoices, nextNumber: counter }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `hikari-sauvegarde-${today()}.json`
    link.click()
    URL.revokeObjectURL(url)
    setToast('Sauvegarde téléchargée.')
  }

  const restoreBackup = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const backup = JSON.parse(await file.text())
      if (!Array.isArray(backup.clients) || !Array.isArray(backup.invoices)) throw new Error('Format de sauvegarde invalide')
      setClients(backup.clients)
      setInvoices(backup.invoices)
      if (Number.isFinite(Number(backup.nextNumber))) setCounter(Number(backup.nextNumber))
      setToast('Sauvegarde restaurée sur cet appareil.')
    } catch {
      setToast('Ce fichier ne contient pas une sauvegarde Hikari valide.')
    } finally { event.target.value = '' }
  }

  const downloadPdf = async () => {
    const savedInvoice = persistCurrent()
    if (!savedInvoice) return
    const preview = previewRef.current
    if (!preview) {
      setToast('L’aperçu de la facture n’est pas disponible.')
      return
    }

    try {
      await document.fonts?.ready
      const { default: html2canvas } = await import('html2canvas')
      const { jsPDF } = await import('jspdf')
      const capture = await html2canvas(preview, {
        scale: 3,
        backgroundColor: '#ffffff',
        useCORS: true,
        allowTaint: false,
        logging: false,
      })
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true })
      const pageWidth = pdf.internal.pageSize.getWidth()
      const pageHeight = pdf.internal.pageSize.getHeight()
      const scale = Math.min(pageWidth / capture.width, pageHeight / capture.height)
      const imageWidth = capture.width * scale
      const imageHeight = capture.height * scale
      const image = capture.toDataURL('image/png')

      pdf.addImage(image, 'PNG', (pageWidth - imageWidth) / 2, (pageHeight - imageHeight) / 2, imageWidth, imageHeight, undefined, 'FAST')
      pdf.save(savedInvoice.number.replaceAll('/', '-') + '.pdf')
      setToast('Votre facture est enregistrée et téléchargée en PDF.')
    } catch (error) {
      console.error('Export PDF depuis l’aperçu impossible :', error)
      setToast('Le téléchargement a échoué. Réessayez dans un instant.')
    }
  }

  const openInvoice = (entry) => {
    setInvoice({ ...entry, items: entry.items?.length ? entry.items : makeInvoice(entry.number).items })
    setSaved(true)
    setActivePage('invoice')
  }

  if (!username) return <LoginScreen
    loginName={loginName} setLoginName={setLoginName} password={password} setPassword={setPassword}
    error={loginError} onSubmit={(event) => {
      event.preventDefault()
      if (!loginName.trim() || !password) { setLoginError('Renseignez votre nom d’utilisateur et votre mot de passe.'); return }
      if (loginName.trim() !== LOCAL_USERNAME || password !== LOCAL_PASSWORD) { setLoginError('Nom d’utilisateur ou mot de passe incorrect.'); return }
      setUsername(loginName.trim()); localStorage.setItem(STORAGE.login, loginName.trim()); setLoginError('')
    }}
  />

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand-lockup"><img src="/logo-hikari.png" alt="Hikari" /><div><strong>Hikari</strong><span>ESPACE FACTURATION</span></div></div>
      <div className="workspace-chip"><span className="workspace-avatar">VH</span><span><b>Vary Hikari</b><small>Distribution</small></span><ChevronDown size={15} /></div>
      <span className="nav-caption">ESPACE DE TRAVAIL</span>
      <nav className="side-nav" aria-label="Navigation principale">
        <button className={activePage === 'invoice' ? 'nav-item active' : 'nav-item'} onClick={() => setActivePage('invoice')}><LayoutDashboard size={17} />Nouvelle facture</button>
        <button className={activePage === 'clients' ? 'nav-item active' : 'nav-item'} onClick={() => setActivePage('clients')}><Users size={17} />Clients <span className="nav-count">{clients.length}</span></button>
        <button className={activePage === 'history' ? 'nav-item active' : 'nav-item'} onClick={() => setActivePage('history')}><Archive size={17} />Historique <span className="nav-count">{invoices.length}</span></button>
      </nav>
      <div className="sidebar-bottom">
        <div className="storage-note"><ShieldCheck size={15} /><span>Vos données restent sur cet appareil.</span></div>
        <button className="nav-item" onClick={exportBackup}><ArrowDownToLine size={17} />Sauvegarder les données</button>
        <button className="nav-item" onClick={() => restoreInput.current?.click()}><Upload size={17} />Restaurer une sauvegarde</button>
        <input ref={restoreInput} className="visually-hidden" type="file" accept="application/json,.json" onChange={restoreBackup} />
        <div className="profile-row"><span className="profile-avatar"><UserRound size={17} /></span><span className="profile-copy"><b>{username}</b><small>Session locale</small></span><button className="icon-button logout" title="Déconnexion" onClick={() => { localStorage.removeItem(STORAGE.login); setUsername('') }}><LogOut size={16} /></button></div>
      </div>
    </aside>

    <main className="main-content">
      <header className="topbar"><div className="breadcrumb">Espace de travail <span>/</span> <b>{activePage === 'invoice' ? 'Facturation' : activePage === 'clients' ? 'Clients' : 'Historique'}</b></div><div className="topbar-right"><span className="secure-label"><ShieldCheck size={15} />Enregistré sur cet appareil</span><span className="topbar-date">{formatDate(today())}</span></div></header>

      {activePage === 'invoice' && <>
        <div className="page-heading"><div><div className="eyebrow"><Sparkles size={14} />VARY HIKARI · DISTRIBUTION</div><h1>Créez une facture en quelques instants.</h1><p>Renseignez la commande. Vous verrez l’aperçu se mettre à jour au fur et à mesure.</p></div><button className="button button-outline new-button" onClick={startNewInvoice}><FilePlus2 size={16} />Nouvelle facture</button></div>
        <div className="stats-row">
          <div className="stat-card"><span className="stat-icon orange"><FileText size={17} /></span><span className="stat-label">Factures enregistrées</span><b>{invoiceCount}</b><small>sur cet appareil</small></div>
          <div className="stat-card"><span className="stat-icon dark"><Users size={17} /></span><span className="stat-label">Clients enregistrés</span><b>{clients.length}</b><small>faciles à retrouver</small></div>
          <div className="stat-card"><span className="stat-icon pale"><Clock3 size={17} /></span><span className="stat-label">Numéro de facture</span><b className="stat-number">{invoice.number}</b><small>attribué au brouillon</small></div>
        </div>
        <div className="composer-grid">
          <section className="form-panel">
            <div className="panel-heading"><div><span className="section-kicker">NOUVELLE FACTURE</span><h2>Informations de la facture</h2></div><span className={saved ? 'save-state is-saved' : 'save-state'}>{saved ? <><Check size={13} />Enregistrée</> : 'Brouillon'}</span></div>
            <div className="form-scroll">
              <div className="form-section">
                <div className="section-title"><span className="section-icon"><UserRound size={15} /></span><div><h3>Client</h3><p>Choisissez un client déjà enregistré ou ajoutez ses coordonnées.</p></div></div>
                <label className="field-label" htmlFor="client-picker">Nom du client</label>
                <div className="select-wrap"><select id="client-picker" value="" onChange={(event) => chooseClient(event.target.value)}><option value="">{clients.length ? 'Nouveau client ou sélectionner…' : 'Nouveau client'}</option>{clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}</select><ChevronDown size={15} /></div>
                <Field label="Nom complet / entreprise" value={invoice.customerName} onChange={(value) => updateInvoice('customerName', value)} placeholder="Ex. Golf du Rova" />
                <Field label="Adresse du client" value={invoice.address} onChange={(value) => updateInvoice('address', value)} placeholder="Rue, quartier, ville" />
                <div className="form-two"><Field label="NIF" value={invoice.nif} onChange={(value) => updateInvoice('nif', value)} placeholder="Numéro NIF" /><Field label="STAT" value={invoice.stat} onChange={(value) => updateInvoice('stat', value)} placeholder="Numéro STAT" /></div>
              </div>
              <div className="form-section compact-section">
                <div className="section-title"><span className="section-icon"><Truck size={15} /></span><div><h3>Livraison ou retrait</h3><p>Choisissez comment votre client recevra sa commande.</p></div></div>
                <div className="choice-row">
                  <button className={invoice.fulfillment === 'delivery' ? 'choice-card chosen' : 'choice-card'} onClick={() => updateInvoice('fulfillment', 'delivery')}><span className="choice-symbol"><Truck size={16} /></span><span><b>À livrer</b><small>À l’adresse indiquée</small></span>{invoice.fulfillment === 'delivery' && <Check size={15} className="choice-check" />}</button>
                  <button className={invoice.fulfillment === 'pickup' ? 'choice-card chosen' : 'choice-card'} onClick={() => updateInvoice('fulfillment', 'pickup')}><span className="choice-symbol"><Store size={16} /></span><span><b>À récupérer</b><small>Retrait sur place</small></span>{invoice.fulfillment === 'pickup' && <Check size={15} className="choice-check" />}</button>
                </div>
                {invoice.fulfillment === 'delivery' ? <div className="form-two delivery-fields"><Field label="Lieu de livraison" value={invoice.deliveryPlace} onChange={(value) => updateInvoice('deliveryPlace', value)} placeholder="Ex. Andakana" icon={<MapPin size={14} />} /><Field label="Frais de livraison (Ar)" value={invoice.deliveryFee} onChange={(value) => updateInvoice('deliveryFee', value)} type="number" min="0" placeholder="3 000" /></div> : <div className="pickup-note"><Store size={14} />Pour un retrait sur place, aucun frais de livraison ne sera ajouté.</div>}
              </div>
              <div className="form-section compact-section">
                <div className="section-title"><span className="section-icon"><Package size={15} /></span><div><h3>Produits commandés</h3><p>Choisissez le riz et indiquez la quantité.</p></div></div>
                <div className="item-editor-head"><span>PRODUIT</span><span>QTÉ (KG)</span><span></span></div>
                <div className="item-list">{invoice.items.map((row) => {
                  const product = PRODUCTS.find((item) => item.id === row.productId)
                  return <div className="item-editor" key={row.id}>
                    <div className="select-wrap product-select"><select aria-label="Produit" value={row.productId} onChange={(event) => updateItem(row.id, 'productId', event.target.value)}>{PRODUCTS.map((item) => <option key={item.id} value={item.id}>{item.name} · {formatAr(item.price)}</option>)}</select><ChevronDown size={14} /></div>
                    <input aria-label={`Quantité de ${product?.name || 'produit'}`} type="number" min="1" step="1" value={row.quantity} onChange={(event) => updateItem(row.id, 'quantity', event.target.value)} />
                    <button className="icon-button remove-line" aria-label="Retirer cette ligne" disabled={invoice.items.length === 1} onClick={() => removeItem(row.id)}><Trash2 size={15} /></button>
                  </div>
                })}</div>
                <button className="add-line" onClick={addItem}><Plus size={15} />Ajouter un produit</button>
              </div>
              <div className="form-section last-section">
                <div className="form-two"><Field label="Date de facture" value={invoice.date} onChange={(value) => updateInvoice('date', value)} type="date" /><div className="field"><label className="field-label" htmlFor="payment">Mode de paiement</label><div className="select-wrap"><select id="payment" value={invoice.payment} onChange={(event) => updateInvoice('payment', event.target.value)}><option>Instantané</option><option>Espèces</option><option>Mobile money</option><option>Virement</option></select><ChevronDown size={14} /></div></div></div>
              </div>
            </div>
            <div className="panel-actions"><button className="button button-outline" onClick={() => { persistCurrent(); }}><Check size={16} />Enregistrer</button><button className="button button-primary" onClick={downloadPdf}><ArrowDownToLine size={16} />Télécharger le PDF</button></div>
          </section>

          <section className="preview-panel">
            <div className="preview-heading"><div><div className="preview-title"><EyeIcon />Aperçu de la facture</div><span>APERÇU EN DIRECT</span></div><span className="a4-badge">A4 · PDF</span></div>
            <div className="paper-stage"><InvoicePreview previewRef={previewRef} invoice={invoice} productTotal={productTotal} deliveryTotal={deliveryTotal} grandTotal={grandTotal} /></div>
            <div className="preview-foot"><CircleHelp size={14} />Votre PDF correspondra à cet aperçu.</div>
          </section>
        </div>
      </>}

      {activePage === 'clients' && <>
        <div className="page-heading page-heading-simple"><div><div className="eyebrow"><Users size={14} />RÉPERTOIRE</div><h1>Vos clients.</h1><p>Les coordonnées sont mémorisées sur ce navigateur pour vos prochaines factures.</p></div><button className="button button-primary" onClick={startNewInvoice}><FilePlus2 size={16} />Créer une facture</button></div>
        <div className="directory-card"><div className="directory-toolbar"><div className="search-box"><Search size={16} /><input value={clientSearch} onChange={(event) => setClientSearch(event.target.value)} placeholder="Rechercher un client…" /></div><span>{clients.length} client{clients.length === 1 ? '' : 's'}</span></div>
          {clients.length === 0 ? <EmptyState icon={<Users size={21} />} title="Aucun client enregistré" text="Vos clients apparaîtront ici dès leur première facture." action={<button className="button button-outline" onClick={startNewInvoice}>Créer une facture</button>} /> : <div className="directory-list">{clients.filter((client) => client.name.toLowerCase().includes(clientSearch.toLowerCase())).map((client) => <div className="directory-row" key={client.id}><span className="client-avatar">{client.name.slice(0, 1).toUpperCase()}</span><span className="directory-name"><b>{client.name}</b><small>{client.address || 'Adresse non renseignée'}</small></span><span className="directory-tax"><small>NIF</small>{client.nif || '—'}</span><span className="directory-tax"><small>STAT</small>{client.stat || '—'}</span><button className="button button-small button-outline" onClick={() => { setInvoice((current) => ({ ...current, customerName: client.name, address: client.address || '', nif: client.nif || '', stat: client.stat || '' })); setActivePage('invoice'); setSaved(false) }}>Utiliser <ArrowUpRight size={13} /></button></div>)}</div>}
        </div>
      </>}

      {activePage === 'history' && <>
        <div className="page-heading page-heading-simple"><div><div className="eyebrow"><Archive size={14} />ARCHIVES LOCALES</div><h1>Historique des factures.</h1><p>Retrouvez les factures enregistrées sur cet appareil.</p></div><button className="button button-primary" onClick={startNewInvoice}><FilePlus2 size={16} />Nouvelle facture</button></div>
        <div className="directory-card"><div className="directory-toolbar"><span className="table-heading">Factures récentes</span><span>{invoices.length} document{invoices.length === 1 ? '' : 's'}</span></div>
          {invoices.length === 0 ? <EmptyState icon={<Archive size={21} />} title="Aucune facture pour le moment" text="Vos factures apparaîtront ici dès que vous en aurez enregistré une." action={<button className="button button-outline" onClick={startNewInvoice}>Créer une facture</button>} /> : <div className="history-list">{invoices.map((entry) => <div className="history-row" key={entry.number}><span className="history-icon"><FileText size={17} /></span><span className="history-main"><b>{entry.number}</b><small>{entry.customerName} · {formatDate(entry.date)}</small></span><span className="history-amount">{formatAr(entry.total)}</span><button className="button button-small button-outline" onClick={() => openInvoice(entry)}>Ouvrir <ArrowUpRight size={13} /></button></div>)}</div>}
        </div>
      </>}
      <footer className="app-footer"><span>© {new Date().getFullYear()} Vary Hikari Distribution</span><span><ShieldCheck size={13} />Données conservées sur cet appareil</span></footer>
    </main>
    {toast && <div className="toast"><Check size={16} />{toast}<button onClick={() => setToast('')} aria-label="Fermer"><X size={14} /></button></div>}
  </div>
}

function Field({ label, value, onChange, placeholder, type = 'text', min, icon }) {
  const id = `field-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
  return <div className="field"><label className="field-label" htmlFor={id}>{label}</label><div className={icon ? 'input-with-icon' : ''}>{icon}<input id={id} type={type} min={min} value={value ?? ''} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} /></div></div>
}

function LoginScreen({ loginName, setLoginName, password, setPassword, error, onSubmit }) {
  return <div className="login-screen"><div className="login-card"><div className="login-brand"><img src="/logo-hikari.png" alt="Logo Hikari" /><span>VARY HIKARI · DISTRIBUTION</span></div><div className="login-intro"><span className="login-mark"><ShieldCheck size={19} /></span><h1>Connectez-vous à votre espace.</h1><p>Retrouvez vos clients et préparez leurs factures depuis votre espace.</p></div><form onSubmit={onSubmit} className="login-form"><Field label="Nom d’utilisateur" value={loginName} onChange={setLoginName} placeholder="Votre nom d’utilisateur" /><Field label="Mot de passe" value={password} onChange={setPassword} type="password" placeholder="Votre mot de passe" />{error && <p className="login-error">{error}</p>}<button className="button button-primary login-submit" type="submit">Ouvrir mon espace <ArrowUpRight size={16} /></button></form><p className="login-note"><ShieldCheck size={14} />Vos données restent dans ce navigateur.</p><p className="login-hint">Démo : hikari / hikari2026</p></div><div className="login-aside"><div className="login-orbit orbit-one"></div><div className="login-orbit orbit-two"></div><div className="login-aside-copy"><span>HIKARI · ESPACE PROFESSIONNEL</span><h2>Une facturation<br />simple et soignée.</h2><p>Créez, prévisualisez et téléchargez vos factures en quelques instants.</p></div><div className="login-card-mini"><FileText size={17} /><span><b>FACTURE A4</b><small>Prête à télécharger</small></span><Check size={15} /></div><span className="login-aside-foot">RIZ · QUALITÉ · CONFIANCE</span></div></div>
}

function EyeIcon() { return <span className="eye-icon"><FileText size={15} /></span> }

function InvoicePreview({ previewRef, invoice, productTotal, deliveryTotal, grandTotal }) {
  return <article ref={previewRef} className="invoice-page">
    <header className="invoice-header"><img src="/logo-hikari.png" alt="Hikari" /><div className="issuer"><b>Vary Hikari</b><span>DISTRIBUTION</span><span>Anosiboribory - Morarano Chrôme</span><span>NIF : 4002074398</span><span>STAT : 01118 33 2017 0 00485</span></div><h2>FACTURE</h2></header>
    <div className="invoice-rule" />
    <div className="invoice-meta"><div className="bill-to"><b>Facturé à</b><strong>{invoice.customerName || 'Nom du client'}</strong><span>{invoice.address || 'Adresse du client'}</span><span>NIF : {invoice.nif || '—'}</span><span>STAT : {invoice.stat || '—'}</span><span className="fulfillment-line">{invoice.fulfillment === 'delivery' ? `Livraison : ${invoice.deliveryPlace || 'Lieu à préciser'}` : 'À récupérer sur place'}</span></div><div className="invoice-details"><b>Détails de la facture</b><div><span>Date :</span><strong>{formatDate(invoice.date)}</strong></div><div><span>N° Facture :</span><strong>{invoice.number}</strong></div><div><span>Paiement :</span><span>{invoice.payment}</span></div></div></div>
    <table className="invoice-table"><thead><tr><th>Description</th><th>Qté</th><th>Unité</th><th>P. unitaire</th><th>Total produit</th></tr></thead><tbody>{invoice.items.map((row) => { const product = PRODUCTS.find((item) => item.id === row.productId) || PRODUCTS[0]; return <tr key={row.id}><td>{product.name}</td><td>{row.quantity || 0}</td><td>Kg</td><td>{formatAr(product.price)}</td><td>{formatAr(product.price * (Number(row.quantity) || 0))}</td></tr> })}</tbody></table>
    <div className="invoice-totals">{invoice.fulfillment === 'delivery' && <div><span>Frais de livraison</span><span>{formatAr(deliveryTotal)}</span></div>}<div><span>Prix total produit</span><span>{formatAr(productTotal)}</span></div><strong><span>Total (Produit + frais)</span><b>{formatAr(grandTotal)}</b></strong></div>
    <div className="stamp-box">Cachet &amp; Signature</div><footer className="invoice-thanks">Vary Hikari vous remercie.</footer>
  </article>
}

function EmptyState({ icon, title, text, action }) { return <div className="empty-state"><span className="empty-icon">{icon}</span><b>{title}</b><p>{text}</p>{action}</div> }

export default App
