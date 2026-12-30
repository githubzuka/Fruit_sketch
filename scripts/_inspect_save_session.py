import inspect

import flask.sessions as fs

print(inspect.getsource(fs.SecureCookieSessionInterface.save_session))
