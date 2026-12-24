# The TURN server for voice

Sailors' voices go straight from browser to browser where they can. Some networks, a company's above all, do not let
them; then both browsers send to this server and it passes the voices on. It is [coturn](https://github.com/coturn/coturn)
on k3s, at `turn.ageddon.com`. It only sees voices in their encrypted form.

The relay (`../worker.js`) gives each browser a name and password for it that work for twelve hours, made from a secret the
two share. There is no password in the site.

## What must reach the cluster

| From the internet | To | For |
|---|---|---|
| UDP 3478 | any node, UDP 3478 | the quick way in |
| TCP 443 | Traefik, as for your other sites | the way in from networks that allow only secure web pages |
| TCP 80 | Traefik | getting the certificate, if your issuer uses HTTP |

DNS: an A record `turn.ageddon.com` with your public address, set to **DNS only** (the grey cloud) in Cloudflare, whose proxy
does not carry TURN. No AAAA record: this is set up for IPv4.

At home, `turn.ageddon.com` must also open from inside the house. Most routers send you back in by your own public address
(NAT loopback, or hairpin). If yours does not, have your home DNS answer that name with a node's address.

The internet provider must give you a public address of your own. Behind carrier NAT nothing can come in.

## Putting it up

It expects k3s as it comes: Traefik on 443, its service load balancer and its network policies. It also needs
[cert-manager](https://cert-manager.io/docs/installation/) (`kubectl get pods -n cert-manager`), with a ClusterIssuer called
`letsencrypt`. If `kubectl get clusterissuer` shows another name, put that in `turn.yaml` in place of `letsencrypt`. If there is
none, `kubectl apply -f issuer.yaml`.

In this folder:

```sh
kubectl create namespace turn
SECRET=$(openssl rand -hex 32)
kubectl -n turn create secret generic turn --from-literal=secret="$SECRET"
kubectl apply -f turn.yaml
kubectl -n turn rollout status deployment/coturn
kubectl -n turn wait --for=condition=Ready certificate/turn-tls --timeout=5m
```

Then give the relay the same secret and publish it:

```sh
cd ..
printf %s "$SECRET" | npx wrangler secret put TURN_SECRET
npx wrangler deploy
```

## Checking it

From somewhere outside the house, such as a phone's hotspot, with the same `$SECRET`:

```sh
TURN_SECRET="$SECRET" python3 check.py
```

It gets a place on the server by UDP and by TLS, sends a word from one to the other, and sees that the server refuses to reach
into a private network. In the simulator, the Together page says of each boat whether her voice comes *through the TURN server*.

If UDP fails, look at the router's rule for 3478. If TLS fails, look at the certificate (`kubectl -n turn describe certificate
turn-tls`) and at the DNS record. `kubectl -n turn logs deploy/coturn` shows what coturn makes of it.

## Notes

- **Relayed voices need no other ports.** The usual advice is to open tens of thousands. Here both ends of a relayed voice end
  in the one pod, which passes them across itself.
- **It cannot be used to get into your network.** coturn refuses private addresses, and the cluster's network policy stops it too.
- **Anyone who can open a room can get a name and password.** They could send traffic of their own through your connection until
  it runs out. Each connection is held to 25 kB a second. To shut everyone out at once, change the secret in both places and
  `kubectl -n turn rollout restart deployment/coturn`.
- **If your public address changes**, the pod notices within five minutes and starts again with the new one. The DNS record is yours
  to keep up to date.
- A network that opens and inspects secure traffic, or allows only named sites, can still block it.
