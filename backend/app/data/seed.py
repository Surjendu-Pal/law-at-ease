from datetime import datetime, timezone
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models import OfficialSource, Helpline, GovernmentAgency, LegalAidCenter, LegalArticle


REVIEWED = datetime(2026, 11, 28, tzinfo=timezone.utc)

SOURCES = [
    {
        "key": "mha-erss",
        "name": "Emergency Response Support System (ERSS), Ministry of Home Affairs",
        "url": "https://www.mha.gov.in/emergency-response-support-system-erss",
        "source_type": "government-emergency",
        "notes": "MHA identifies 112 as the single nationwide emergency number for all kinds of emergencies."
    },
    {
        "key": "wcd-child-helpline",
        "name": "Child Helpline 1098, Ministry of Women and Child Development",
        "url": "https://www.wcd.gov.in/offerings/child-helpline-1098",
        "source_type": "government-helpline",
        "notes": "Child Helpline operates with state and district functionaries and is integrated with ERSS 112."
    },
    {
        "key": "mha-women-helpline",
        "name": "Women safety guidance, Ministry of Home Affairs",
        "url": "https://bprd.mha.gov.in/uploads/pdf/1792750541_0b81a842e81fcfceb1d2.pdf",
        "source_type": "government-guidance",
        "notes": "MHA guidance references 181 and 1091. State and UT arrangements can vary."
    },
    {
        "key": "i4c-cybercrime",
        "name": "National Cyber Crime Reporting Portal",
        "url": "https://www.cybercrime.gov.in/",
        "source_type": "government-portal",
        "notes": "For financial cyber fraud, the Ministry of Home Affairs also identifies helpline 1930."
    },
    {
        "key": "nalsa",
        "name": "National Legal Services Authority (NALSA)",
        "url": "https://nalsa.gov.in/promoting-inclusive-legal-system/",
        "source_type": "government-legal-aid",
        "notes": "Official NALSA page lists the toll-free legal aid helpline 15100."
    },
    {
        "key": "nalsa-faq",
        "name": "NALSA legal aid FAQs",
        "url": "https://nalsa.gov.in/faqs/",
        "source_type": "government-legal-aid",
        "notes": "Official eligibility guidance under section 12 of the Legal Services Authorities Act."
    },
    {
        "key": "consumer-nch",
        "name": "National Consumer Helpline, Department of Consumer Affairs",
        "url": "https://consumerhelpline.gov.in/public/contact",
        "source_type": "government-helpline",
        "notes": "Official page lists 1915 and 1800-11-4000 and call hours."
    },
    {
        "key": "cpgrams",
        "name": "Centralised Public Grievance Redress and Monitoring System",
        "url": "https://www.pgportal.gov.in/",
        "source_type": "government-portal",
        "notes": "The official portal describes grievance routing to ministries and states."
    },
    {
        "key": "passport-seva",
        "name": "Passport Seva, Ministry of External Affairs",
        "url": "https://www.passportindia.gov.in/psp/Grievance",
        "source_type": "government-portal",
        "notes": "Official grievance page lists Passport Seva grievance and call-centre channels."
    },
    {
        "key": "rbi-cms",
        "name": "Reserve Bank of India Complaint Management System",
        "url": "https://www.rbi.org.in/CommonPerson/English/Scripts/FAQs.aspx?Id=3407",
        "source_type": "regulator-complaints",
        "notes": "Official RBI page describes when and how a CMS complaint may be filed."
    },
    {
        "key": "constitution-2026",
        "name": "Constitution of India, Legislative Department (as on 10 September 2026)",
        "url": "https://www.legislative.gov.in/static/uploads/2025/08/b9a933fb88c0a5afba254256bc55a3f0.pdf",
        "source_type": "official-legal-text",
        "notes": "Current Constitution text published by the Legislative Department."
    },
    {
        "key": "india-code",
        "name": "India Code",
        "url": "https://www.indiacode.nic.in/",
        "source_type": "official-legal-repository",
        "notes": "Government of India repository for legislation."
    }
]

HELPLINES = [
    ("Emergency Response Support System 112", "Emergency", "112", "Ministry of Home Affairs / State and UT ERSS", "All India", "National", "All kinds of emergencies; availability through state/UT ERSS", "https://www.mha.gov.in/emergency-response-support-system-erss", "mha-erss"),
    ("Women Helpline", "Women safety", "181", "State/UT Women Helpline services", "All India", "National", "State and UT arrangements may vary", "https://bprd.mha.gov.in/uploads/pdf/1792750541_0b81a842e81fcfceb1d2.pdf", "mha-women-helpline"),
    ("Child Helpline", "Child safety", "1098", "Ministry of Women and Child Development / State and District Child Protection Units", "All India", "National", "24 hours, as described by the Ministry", "https://www.wcd.gov.in/offerings/child-helpline-1098", "wcd-child-helpline"),
    ("Cyber financial fraud helpline", "Cybercrime and online fraud", "1930", "Indian Cyber Crime Coordination Centre, Ministry of Home Affairs", "All India", "National", "For reporting financial cyber fraud", "https://www.cybercrime.gov.in/", "i4c-cybercrime"),
    ("NALSA legal aid helpline", "Legal aid", "15100", "National Legal Services Authority", "All India", "National", "Toll-free; check NALSA for current service details", "https://nalsa.gov.in/promoting-inclusive-legal-system/", "nalsa"),
    ("National Consumer Helpline", "Consumer protection", "1915", "Department of Consumer Affairs", "All India", "National", "08:00–20:00, daily except national holidays", "https://consumerhelpline.gov.in/public/contact", "consumer-nch"),
    ("National Consumer Helpline (alternate)", "Consumer protection", "1800-11-4000", "Department of Consumer Affairs", "All India", "National", "08:00–20:00, daily except national holidays", "https://consumerhelpline.gov.in/public/contact", "consumer-nch"),
    ("Passport Seva National Call Centre", "Passport services", "1800-258-1800", "Ministry of External Affairs", "All India", "National", "Citizen service executive support 08:00–22:00; IVRS 24 hours", "https://www.passportindia.gov.in/psp/contactUs", "passport-seva")
]

AGENCIES = [
    {
        "name": "Emergency Response Support System (112)",
        "slug": "emergency-response-112",
        "category": "Police and public safety",
        "description": "Nationwide emergency response access for urgent safety, police, fire, health and related emergencies.",
        "jurisdiction": "All States and Union Territories",
        "responsibilities": ["Receives emergency requests through ERSS channels", "Routes actionable calls to the relevant state or UT response service"],
        "issue_keywords": ["police", "danger", "assault", "fire", "ambulance", "medical emergency", "domestic violence", "human trafficking"],
        "official_url": "https://www.mha.gov.in/emergency-response-support-system-erss",
        "complaint_portal": "https://112.gov.in/"
    },
    {
        "name": "National Cyber Crime Reporting Portal",
        "slug": "national-cyber-crime-reporting-portal",
        "category": "Cybercrime",
        "description": "Ministry of Home Affairs portal for reporting cybercrime. For an ongoing financial cyber fraud, the MHA identifies 1930 as the helpline for assistance with reporting.",
        "jurisdiction": "India",
        "responsibilities": ["Cybercrime reporting", "Financial cyber fraud reporting"],
        "issue_keywords": ["cyber", "online fraud", "upi", "bank fraud", "phishing", "social media abuse", "identity theft"],
        "official_url": "https://www.cybercrime.gov.in/",
        "complaint_portal": "https://www.cybercrime.gov.in/"
    },
    {
        "name": "National Consumer Helpline",
        "slug": "national-consumer-helpline",
        "category": "Consumer protection",
        "description": "Pre-litigation consumer grievance channel of the Department of Consumer Affairs.",
        "jurisdiction": "India",
        "responsibilities": ["Consumer grievance registration through official channels", "Guidance on the consumer grievance process"],
        "issue_keywords": ["consumer", "refund", "online shopping", "defective product", "service complaint", "ecommerce"],
        "official_url": "https://consumerhelpline.gov.in/",
        "complaint_portal": "https://consumerhelpline.gov.in/"
    },
    {
        "name": "Centralised Public Grievance Redress and Monitoring System",
        "slug": "cpgrams",
        "category": "Government grievances",
        "description": "Online platform for public grievances about service delivery, connected to Government of India ministries and States.",
        "jurisdiction": "India; Central Government ministries and participating State authorities",
        "responsibilities": ["Lodge eligible public service delivery grievances", "Track a grievance using its registration ID", "Submit an appeal where available"],
        "issue_keywords": ["government service", "department complaint", "public grievance", "pension", "service delivery"],
        "official_url": "https://www.pgportal.gov.in/",
        "complaint_portal": "https://www.pgportal.gov.in/"
    },
    {
        "name": "Passport Seva",
        "slug": "passport-seva",
        "category": "Passport services",
        "description": "Ministry of External Affairs portal for passport services, feedback and grievances.",
        "jurisdiction": "India",
        "responsibilities": ["Passport application and service information", "Passport feedback and grievance registration"],
        "issue_keywords": ["passport", "passport application", "passport delay", "passport grievance", "travel document"],
        "official_url": "https://www.passportindia.gov.in/psp",
        "complaint_portal": "https://www.passportindia.gov.in/psp/Grievance"
    },
    {
        "name": "Reserve Bank of India Complaint Management System",
        "slug": "rbi-complaint-management-system",
        "category": "Banking complaints",
        "description": "RBI's official channel for eligible complaints about regulated entities under the applicable RBI grievance framework.",
        "jurisdiction": "India",
        "responsibilities": ["Provide an online complaint channel for eligible grievances against covered regulated entities", "Allow online tracking of registered complaints"],
        "issue_keywords": ["bank", "banking", "nbfc", "payment", "digital payment", "ombudsman", "rbi complaint"],
        "official_url": "https://www.rbi.org.in/",
        "complaint_portal": "https://cms.rbi.org.in/"
    },
    {
        "name": "National Legal Services Authority",
        "slug": "nalsa",
        "category": "Legal aid",
        "description": "National authority for legal services and legal aid information, including routes to State and District Legal Services Authorities.",
        "jurisdiction": "India",
        "responsibilities": ["Publish legal aid information", "Help people locate appropriate legal services institutions", "Provide toll-free legal aid helpline 15100"],
        "issue_keywords": ["free lawyer", "legal aid", "legal advice", "court help", "domestic violence", "trafficking"],
        "official_url": "https://nalsa.gov.in/",
        "complaint_portal": "https://nalsa.gov.in/legal-aid/"
    }
]

ARTICLES = [
    ("Right to Equality", "right-to-equality", "Fundamental Rights", "Articles 14–18", "The Constitution guarantees equality before the law and equal protection of the laws, subject to the text and limits of the relevant provisions.", "For example, a person may seek information about a public authority's decision that appears to apply rules differently. The facts and available remedy depend on the matter.", ["Equality does not mean every legal rule must treat every situation identically." ]),
    ("Right to Freedom", "right-to-freedom", "Fundamental Rights", "Articles 19–22", "Part III protects specified freedoms and safeguards. Their scope and limits depend on the exact constitutional provision and applicable law.", "Before acting on a rights question, check the relevant article and current law; restrictions and procedures can apply.", ["A constitutional freedom may be subject to constitutionally permitted restrictions."]),
    ("Right Against Exploitation", "right-against-exploitation", "Fundamental Rights", "Articles 23–24", "The Constitution prohibits trafficking and forced labour, and restricts employment of children in factories, mines and other hazardous work as stated in Article 24.", "Someone facing coercion or trafficking may seek immediate safety support and contact the appropriate authority or legal aid service.", ["The constitutional text should be read with current legislation and the facts of the situation."]),
    ("Freedom of Religion", "freedom-of-religion", "Fundamental Rights", "Articles 25–28", "Part III protects specified freedoms of conscience and religion, subject to public order, morality, health and the other provisions of Part III.", "For a specific dispute, identify the public authority and the exact action at issue before seeking legal advice.", ["The right is subject to the limits stated in the Constitution."]),
    ("Cultural and Educational Rights", "cultural-educational-rights", "Fundamental Rights", "Articles 29–30", "The Constitution provides protections related to conserving distinct language, script or culture and to certain minority educational institutions.", "A school or institution question may involve specific rules and facts; use the official constitutional text and seek qualified advice.", ["Not every education issue is decided by Articles 29 or 30 alone."]),
    ("Right to Constitutional Remedies", "constitutional-remedies", "Fundamental Rights", "Article 32", "Article 32 provides a route to the Supreme Court for enforcement of Fundamental Rights, subject to the Constitution and court procedure.", "A person considering court action should consult a qualified lawyer or legal aid authority about jurisdiction, procedure and deadlines.", ["This page is an overview and does not determine whether a particular court application is appropriate."]),
    ("Fundamental Duties", "fundamental-duties", "Fundamental Duties", "Article 51A", "Part IV-A sets out Fundamental Duties of citizens, including respecting the Constitution and national symbols and promoting harmony, as expressed in Article 51A.", "Use the official Constitution text to read the full list and wording of the duties.", ["Fundamental Duties are not a substitute for the specific rules governing a legal dispute."]),
    ("Free Legal Aid", "free-legal-aid", "Everyday legal awareness", "Legal Services Authorities Act, 1987, sections 12–13", "NALSA explains that free legal services are available to people who meet statutory categories or applicable income criteria. An authority must consider the legal aid application under the Act.", "Contact NALSA on 15100 or approach the relevant State or District Legal Services Authority to check eligibility and apply.", ["Eligibility details and income limits can vary by State and by court level."]),
    ("Consumer Grievances", "consumer-grievances", "Everyday legal awareness", "Official National Consumer Helpline", "The Department of Consumer Affairs provides the National Consumer Helpline as a channel for consumer grievance assistance.", "Keep invoices, order details and communications. Check the official NCH portal or call 1915 for current registration options.", ["The NCH is a grievance assistance channel; it does not guarantee a particular resolution."]),
    ("Cyber Financial Fraud", "cyber-financial-fraud", "Everyday legal awareness", "Ministry of Home Affairs cybercrime resources", "The Ministry of Home Affairs identifies 1930 as the helpline for assistance with reporting financial cyber fraud and the National Cyber Crime Reporting Portal as an online route.", "If money has been transferred in a suspected financial cyber fraud, report promptly through 1930 and the official portal. Contact your bank through its official channel as appropriate.", ["Reporting does not guarantee recovery. Preserve transaction details and follow official instructions."]),
    ("Public Service Grievances", "public-service-grievances", "Everyday legal awareness", "CPGRAMS", "CPGRAMS is an online system for public grievances related to service delivery and connects to central ministries and State authorities.", "Check the portal's scope, file through the official website and retain the grievance registration ID.", ["The portal states that grievances sent by email will not be entertained; use the official submission route."])
]


def seed_database(db: Session) -> None:
    if db.scalar(select(OfficialSource.id).limit(1)):
        return
    sources: dict[str, OfficialSource] = {}
    for item in SOURCES:
        source = OfficialSource(**item, jurisdiction="India", verification_status="verified", last_checked_at=REVIEWED)
        db.add(source)
        sources[item["key"]] = source
    db.flush()
    for values in HELPLINES:
        name, category, phone, department, state, coverage, hours, url, source_key = values
        db.add(Helpline(
            name=name, category=category, phone_number=phone, department=department,
            state=state, coverage=coverage, operating_hours=hours, official_url=url,
            source_id=sources[source_key].id, verification_status="verified",
            verified_at=REVIEWED, publication_status="published"
        ))
    for item in AGENCIES:
        db.add(GovernmentAgency(
            **item, source_id=sources["mha-erss" if item["slug"] == "emergency-response-112" else {
                "national-cyber-crime-reporting-portal": "i4c-cybercrime",
                "national-consumer-helpline": "consumer-nch",
                "cpgrams": "cpgrams",
                "passport-seva": "passport-seva",
                "rbi-complaint-management-system": "rbi-cms",
                "nalsa": "nalsa"
            }[item["slug"]]].id,
            verification_status="verified", verified_at=REVIEWED, publication_status="published"
        ))
    db.add(LegalAidCenter(
        name="National Legal Services Authority (NALSA)",
        center_type="National legal services authority",
        address="India",
        public_contact="15100",
        official_url="https://nalsa.gov.in/",
        source_id=sources["nalsa"].id,
        verification_status="verified",
        verified_at=REVIEWED,
        publication_status="published"
    ))
    for title, slug, category, reference, summary, example, misunderstandings in ARTICLES:
        source_key = "constitution-2026" if category in {"Fundamental Rights", "Fundamental Duties"} else {
            "Everyday legal awareness": {
                "free-legal-aid": "nalsa-faq",
                "consumer-grievances": "consumer-nch",
                "cyber-financial-fraud": "i4c-cybercrime",
                "public-service-grievances": "cpgrams"
            }[slug]
        }[category]
        db.add(LegalArticle(
            title=title, slug=slug, category=category, summary=summary, content=summary,
            practical_example=example, common_misunderstandings=misunderstandings,
            language="en", legal_reference=reference, source_url=sources[source_key].url,
            source_id=sources[source_key].id, publication_status="published", reviewed_at=REVIEWED
        ))
    db.commit()
