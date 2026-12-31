rules_version = '2';

// Kindword: who can read and change what.
//
//   admins/{uid}                 people who can use the admin page (added by hand in the Firebase console)
//   jobs/{jobId}                 openings, public unless hidden
//   jobs/{jobId}/private/contact referrer and hiring team emails, only for signed-in people
//   applications/{jobId_uid}     one application per person per job
//
// Rules do not filter lists. A public job list must ask for where('hidden', '==', false),
// "my requests" for where('uid', '==', myUid), and applicants for where('jobOwner', '==', myUid).

service cloud.firestore {
  match /databases/{database}/documents {

    // ---------- helpers ----------

    function signedIn() {
      return request.auth != null;
    }
    function isMe(uid) {
      return signedIn() && request.auth.uid == uid;
    }
    function isAdmin() {
      return signedIn() && exists(/databases/$(database)/documents/admins/$(request.auth.uid));
    }
    function text(value, min, max) {
      return value is string && value.size() >= min && value.size() <= max;
    }
    function emailAddress(value) {
      return text(value, 5, 120) && value.matches('[^@\\s]+@[^@\\s]+\\.[^@\\s]+');
    }
    function skillList(value, min) {
      return value is list && value.size() >= min && value.size() <= 6 && value.join(',').size() <= 220;
    }
    function changedOnly(fields) {
      return request.resource.data.diff(resource.data).affectedKeys().hasOnly(fields);
    }

    // ---------- admins ----------

    match /admins/{uid} {
      allow get: if isMe(uid);
      // Nobody can make themselves an admin from the website.
      allow list, write: if false;
    }

    // ---------- jobs ----------

    function validJob(job) {
      return job.keys().hasOnly(['title', 'company', 'city', 'field', 'exp', 'lo', 'hi', 'skills', 'about', 'name', 'role', 'slots', 'owner', 'hidden', 'at'])
        && text(job.title, 1, 80)
        && text(job.company, 1, 60)
        && text(job.city, 1, 40)
        && job.field in ['Accounts and finance', 'Technology', 'Design', 'Sales and marketing', 'Education', 'People and HR', 'Operations']
        && job.exp is int && job.exp >= 0 && job.exp <= 30
        && job.lo is number && job.lo >= 0.5
        && job.hi is number && job.hi >= job.lo && job.hi <= 500
        && skillList(job.skills, 1)
        && text(job.about, 30, 1000)
        && text(job.name, 1, 80)
        && text(job.role, 1, 80)
        && job.slots is int && job.slots >= 1 && job.slots <= 20
        && job.hidden is bool;
    }

    match /jobs/{jobId} {
      allow read: if resource.data.hidden == false || isMe(resource.data.owner) || isAdmin();

      allow create: if isMe(request.resource.data.owner)
        && validJob(request.resource.data)
        && request.resource.data.hidden == false
        && request.resource.data.at == request.time;

      // The person who posted it can edit it. Only an admin can hide it or show it again.
      allow update: if validJob(request.resource.data)
        && (
          (isMe(resource.data.owner) && !request.resource.data.diff(resource.data).affectedKeys().hasAny(['owner', 'at', 'hidden']))
          || (isAdmin() && !request.resource.data.diff(resource.data).affectedKeys().hasAny(['owner', 'at']))
        );

      allow delete: if isMe(resource.data.owner) || isAdmin();

      match /private/contact {
        function validContact(contact) {
          return contact.keys().hasOnly(['email', 'hr'])
            && emailAddress(contact.email)
            && (contact.get('hr', '') == '' || emailAddress(contact.hr));
        }
        allow get: if signedIn();
        // getAfter lets the job and its contact be saved together in one batch.
        allow create, update: if validContact(request.resource.data)
          && (isMe(getAfter(/databases/$(database)/documents/jobs/$(jobId)).data.owner) || isAdmin());
        allow delete: if isAdmin()
          || isMe(get(/databases/$(database)/documents/jobs/$(jobId)).data.owner);
      }
    }

    // ---------- applications ----------

    function validApplication(a) {
      return a.keys().hasOnly(['uid', 'jobId', 'jobOwner', 'title', 'company', 'name', 'email', 'note', 'skills', 'cv', 'file', 'status', 'at'])
        && text(a.name, 1, 80)
        && emailAddress(a.email)
        && text(a.note, 40, 800)
        && skillList(a.skills, 0)
        && (a.get('cv', '') == '' || (text(a.cv, 9, 300) && a.cv.matches('https://.*')))
        && text(a.get('file', ''), 0, 200)
        && a.status == 0
        && a.at == request.time;
    }
    // The job must exist, be open, and match what the application says about it.
    function matchesJob(a) {
      let job = get(/databases/$(database)/documents/jobs/$(a.jobId)).data;
      return job.hidden == false
        && a.jobOwner == job.owner
        && a.title == job.title
        && a.company == job.company;
    }
    function validStatus(a) {
      return a.status in [-1, 0, 1, 2, 3, 4]
        && a.get('times', {}) is map
        && a.get('stopped', 0) in [0, 1, 2, 3, 4];
    }

    match /applications/{id} {
      allow read: if isMe(resource.data.uid) || isMe(resource.data.jobOwner) || isAdmin();

      allow create: if isMe(request.resource.data.uid)
        && id == request.resource.data.jobId + '_' + request.auth.uid
        && validApplication(request.resource.data)
        && matchesJob(request.resource.data);

      // Only the person who posted the job, or an admin, can change the status.
      // Nobody can change what the applicant wrote.
      allow update: if (isMe(resource.data.jobOwner) || isAdmin())
        && changedOnly(['status', 'times', 'stopped'])
        && validStatus(request.resource.data);

      // The applicant can withdraw, and an admin can delete.
      allow delete: if isMe(resource.data.uid) || isAdmin();
    }

    // Everything not listed above is blocked.
  }
}
