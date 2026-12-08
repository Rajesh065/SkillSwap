import random
random.seed(7)
S="Python,Cooking,Guitar,Photography,Spoken English,Solar repair,Yoga,Tailoring,Gardening,AI tools,Video editing,Accounting".split(",")
F="Asha Ravi Meena Kiran Arjun Sara John Lina Omar Priya Chen Maya".split()
L="Rao Das Khan Lee Roy Iyer Paul Nair Silva Shah".split()
C="Pune Chennai Hyderabad Delhi Kochi Vizag Mumbai Jaipur".split()
def page(title,body,r=""):
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} | SkillSwap</title>
<link rel="stylesheet" href="{r}style.css">
</head>
<body>
<nav>
<b>SkillSwap</b>
<a href="{r}index.html">Feed</a>
<a href="{r}explore.html">Explore</a>
<a href="{r}requests.html">My requests</a>
<a href="{r}about.html">How it works</a>
<a href="{r}user.html">User</a>
<a href="{r}faculty.html">Faculty</a>
<a href="{r}admin.html">Admin</a>
<a href="{r}owner.html">Owner</a>
<span id="who"></span>
<button id="out">Sign out</button>
<button data-theme>Light or dark</button>
</nav>
<main>
{body}
</main>
<script src="{r}data.js"></script>
<script src="{r}app.js"></script>
</body>
</html>
'''
members=[]
for i in range(1,2001):
    n=f"{random.choice(F)} {random.choice(L)}";s,w=random.sample(S,2);c=random.choice(C)
    members.append((i,n,s,w,c))
    posts="\n".join(f'''<article>
<h3>{random.choice(S)} session {k}</h3>
<p>{n} offers a {random.choice([30,45,60,90])}-minute session in {c}.</p>
<p>Level: {random.choice(["Beginner","Intermediate","Advanced"])}</p>
<button data-like="m{i}p{k}">Like</button>
<button data-request="{n}: session {k}">Request swap</button>
</article>''' for k in range(1,33))
    prev,nxt=(i-2)%2000+1,i%2000+1
    open(f"members/{i}.html","w").write(page(n,f'''<h1>{n}</h1>
<p>Teaches {s}. Wants to learn {w}. Lives in {c}.</p>
<button data-follow="{i}">Follow</button>
<p><a href="{prev}.html">Previous member</a> | <a href="{nxt}.html">Next member</a></p>
{posts}''',"../"))
open("data.js","w").write("const MEMBERS="+str([list(m) for m in members])+";\n")
open("index.html","w").write(page("Feed",'''<header class="hero"><h1>Trade what you know</h1><p>Teach one skill, learn another. No money changes hands.</p><a href="explore.html">Find a swap partner</a></header>
<section class="tiles">'''+''.join(f'<a href="explore.html?q={x}">{x}</a>' for x in S)+'''</section>
<h2>Community feed</h2>
<form id="post"><input required maxlength="200" placeholder="I can teach..., I want to learn..."><button>Publish</button></form>
<div id="feed"></div>'''))
open("explore.html","w").write(page("Explore",'''<h1>Find a member</h1>
<input id="search" placeholder="Search name, skill or city">
<div id="results"></div><button id="more">Show more</button>'''))
open("requests.html","w").write(page("My requests",'<h1>My requests</h1><div id="reqs"></div>'))

info=[("Pick a partner","Search by skill or city, then open a profile."),("Request a swap","Choose a session and press Request swap."),("Agree on a time","Decide whether to meet online or in a public place."),("Teach and learn","Prepare a short plan and take turns."),("Stay safe","Never share passwords or send money to another member."),("Is it free?","This demo has no payments. Members trade time.")]
open("about.html","w").write(page("How it works","<h1>How it works</h1>"+"".join(f"<article><h3>{a}</h3><p>{b}</p></article>" for a,b in info)))
for key,title in [("user","User dashboard"),("admin","Admin dashboard"),("owner","Owner dashboard"),("faculty","Faculty dashboard")]:
    open(key+".html","w").write(page(title,f'<header class="hero"><h1>{title}</h1><p>Demo view using sample and browser-saved data.</p></header><div id="dash" data-role="{key}"></div>'))

open("login.html","w").write(page("Sign in","""<div class="auth">
<section class="pitch"><h2>Teach something. Learn something.</h2><p>Swap your time and skills with people in your city.</p></section>
<form id="login"><h1>Welcome back</h1>
<p>Pick a demo role to fill in the details, then sign in.</p>
<div class="roles">"""+"".join(f'<button type="button" data-fill="{r}">{r.title()}</button>' for r in ["user","faculty","admin","owner"])+"""</div>
<label>Email<input name="email" type="email" required autocomplete="username"></label>
<label>Password<input name="pass" type="password" required autocomplete="current-password"></label>
<button>Sign in</button><p id="msg" role="alert">The site scripts did not load. Extract the whole zip, then open login.html from the extracted folder.</p></form></div>"""))
