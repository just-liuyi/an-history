// 域名层级工具：用于确定「根域」（可注册域 eTLD+1）。
//
// 精确判定可注册域需要 Public Suffix List（约 230KB）。这里内嵌常见公共后缀，
// 覆盖绝大多数真实站点；未收录的后缀退化成「最后两段」的近似判断。
// 全部是静态数据，运行时不发任何网络请求。

// 多段公共后缀：这些后缀本身不是「可注册域」，真正的根域还要再往前一段。
// 例如 co.uk -> example.co.uk 才是根域；com.cn -> feishu.com.cn 才是根域。
const MULTI_LABEL_SUFFIXES = new Set(
  `
  ac.uk co.uk gov.uk ltd.uk me.uk net.uk nhs.uk org.uk plc.uk police.uk sch.uk
  com.cn net.cn org.cn gov.cn edu.cn ac.cn
  com.hk edu.hk gov.hk idv.hk net.hk org.hk
  com.tw edu.tw gov.tw idv.tw net.tw org.tw club.tw ebiz.tw game.tw
  com.sg edu.sg gov.sg net.sg org.sg per.sg
  com.au net.au org.au edu.au gov.au asn.au id.au
  co.nz net.nz org.nz govt.nz ac.nz geek.nz gen.nz kiwi.nz maori.nz school.nz
  co.jp ne.jp or.jp ac.jp ad.jp ed.jp go.jp gr.jp lg.jp
  co.kr ne.kr or.kr re.kr pe.kr go.kr ac.kr
  com.br net.br org.br gov.br edu.br mil.br art.br blog.br eco.br
  co.in net.in org.in firm.in gen.in ind.in nic.in ac.in edu.in res.in gov.in mil.in
  com.mx net.mx org.mx edu.mx gob.mx
  com.ar net.ar org.ar edu.ar gob.ar gov.ar
  com.tr net.tr org.tr edu.tr gov.tr av.tr bbs.tr bel.tr biz.tr gen.tr info.tr k12.tr name.tr tel.tr web.tr
  co.za net.za org.za gov.za ac.za edu.za web.za
  com.ua net.ua org.ua gov.ua edu.ua in.ua
  com.ru net.ru org.ru pp.ru msk.ru spb.ru
  co.il net.il org.il ac.il gov.il k12.il muni.il idf.il
  com.my net.my org.my gov.my edu.my name.my
  com.ph net.ph org.ph gov.ph edu.ph mil.ph ngo.ph
  com.vn net.vn org.vn edu.vn gov.vn int.vn ac.vn biz.vn info.vn name.vn pro.vn health.vn
  co.th in.th ac.th go.th mi.th net.th or.th
  com.sa net.sa org.sa gov.sa edu.sa med.sa pub.sa sch.sa
  com.eg net.eg org.eg gov.eg edu.eg mil.eg sci.eg
  com.pk net.pk org.pk gov.pk edu.pk fam.pk biz.pk web.pk
  com.bd net.bd org.bd gov.bd edu.bd ac.bd
  com.np net.np org.np gov.np edu.np
  com.lk net.lk org.lk gov.lk edu.lk ngo.lk soc.lk web.lk
  co.id net.id org.id web.id ac.id sch.id go.id mil.id my.id biz.id
  com.co net.co org.co edu.co gov.co mil.co nom.co
  com.pe net.pe org.pe edu.pe gob.pe nom.pe mil.pe
  com.ve net.ve org.ve edu.ve gov.ve mil.ve
  com.ec net.ec org.ec edu.ec gov.ec mil.ec
  com.uy net.uy org.uy edu.uy gub.uy mil.uy
  com.py net.py org.py edu.py gov.py mil.py
  com.bo net.bo org.bo edu.bo gov.bo mil.bo int.bo
  com.do net.do org.do edu.do gov.do mil.do art.do
  com.gt net.gt org.gt edu.gt gob.gt mil.gt ind.gt
  com.sv net.sv org.sv edu.sv gob.sv mil.sv
  com.hn net.hn org.hn edu.hn gob.hn mil.hn
  com.ni net.ni org.ni edu.ni gob.ni mil.ni
  com.pa net.pa org.pa edu.pa gob.pa mil.pa
  co.ke or.ke ne.ke go.ke ac.ke sc.ke me.ke mobi.ke info.ke
  com.ng net.ng org.ng gov.ng edu.ng sch.ng name.ng mobi.ng
  co.tz ac.tz go.tz hotel.tz info.tz me.tz mil.tz mobi.tz ne.tz or.tz sc.tz tv.tz
  co.ug ac.ug sc.ug go.ug ne.ug or.ug com.ug med.ug ngo.ug law.ug ltd.ug inc.ug
  co.zw ac.zw gov.zw mil.zw org.zw
  com.gh edu.gh gov.gh org.gh mil.gh
  com.et gov.et org.et edu.et biz.et name.et info.et net.et
  co.ao ed.ao gv.ao it.ao og.ao pb.ao
  co.mz ed.mz gov.mz ac.mz org.mz
  co.bw org.bw
  co.zm com.zm edu.zm gov.zm net.zm org.zm sch.zm
  co.mu com.mu net.mu org.mu gov.mu ac.mu or.mu
  com.mt net.mt org.mt edu.mt gov.mt
  com.cy net.cy org.cy pro.cy name.cy tm.cy ltd.cy biz.cy press.cy
  com.gr net.gr org.gr edu.gr gov.gr
  com.pt edu.pt gov.pt int.pt net.pt nome.pt org.pt publ.pt
  com.es net.es org.es edu.es gob.es nom.es
  com.pl net.pl org.pl edu.pl gov.pl info.pl biz.pl waw.pl
  com.ro org.ro nt.ro nom.ro info.ro rec.ro arts.ro firm.ro store.ro
  com.hr from.hr iz.hr name.hr
  com.ba edu.ba gov.ba mil.ba net.ba org.ba
  com.mk org.mk edu.mk gov.mk net.mk
  com.al edu.al gov.al mil.al net.al org.al
  com.ge edu.ge gov.ge mil.ge net.ge org.ge pvt.ge
  com.az net.az int.az gov.az org.az edu.az info.az pp.az mil.az name.az pro.az biz.az
  com.kz edu.kz gov.kz mil.kz net.kz org.kz
  com.by net.by org.by gov.by mil.by edu.by
  com.uz co.uz net.uz org.uz
  com.tj net.tj org.tj edu.tj gov.tj mil.tj
  com.kg net.kg org.kg edu.kg gov.kg mil.kg
  `
    .trim()
    .split(/\s+/),
);

// 私有后缀：托管平台给每个用户一个独立站点，按「根域」切开更符合直觉。
// 例如 a.github.io 与 b.github.io 是不同站点，不应合并。
const PRIVATE_SUFFIXES = new Set(
  `
  github.io gitlab.io bitbucket.io
  vercel.app netlify.app netlify.com pages.dev workers.dev
  herokuapp.com appspot.com firebaseapp.com web.app
  azurewebsites.net cloudfront.net s3.amazonaws.com
  blogspot.com onrender.com fly.dev railway.app glitch.me
  surge.sh ngrok.io ngrok-free.app repl.co
  `.trim().split(/\s+/),
);

const IPV4 = /^\d{1,3}(?:\.\d{1,3}){3}$/;

/** IPv4 字面量或 IPv6（URL.hostname 对 IPv6 会去掉方括号，含冒号）。 */
export function isIpHost(host) {
  if (!host) return false;
  if (IPV4.test(host)) return true;
  return host.includes(':');
}

/** 归一化：小写、去掉末尾的点。 */
export function normalizeHost(host) {
  return String(host || '').toLowerCase().replace(/\.+$/, '');
}

/**
 * 返回 host 所属的公共后缀（public suffix）。
 * 未收录的后缀退化为最后一段。
 */
export function publicSuffix(host) {
  const labels = normalizeHost(host).split('.');
  for (let n = Math.min(3, labels.length - 1); n >= 1; n--) {
    const candidate = labels.slice(-n).join('.');
    if (MULTI_LABEL_SUFFIXES.has(candidate) || PRIVATE_SUFFIXES.has(candidate)) {
      return candidate;
    }
  }
  return labels[labels.length - 1] || '';
}

/**
 * 可注册域（eTLD+1）：`www.doubao.com` -> `doubao.com`；`a.b.example.co.uk` -> `example.co.uk`。
 * IP 和单段主机名原样返回。
 */
export function registrableDomain(host) {
  const h = normalizeHost(host);
  if (!h) return '';
  if (isIpHost(h) || !h.includes('.')) return h;

  const labels = h.split('.');
  const suffix = publicSuffix(h);
  const suffixLen = suffix ? suffix.split('.').length : 1;
  const minLabels = suffixLen + 1;
  if (labels.length <= minLabels) return h;

  return labels.slice(labels.length - minLabels).join('.');
}
